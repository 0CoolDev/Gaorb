import {
  users,
  loginSessions,
  securityEvents,
  type User,
  type InsertUser,
  type SecurityEvent,
  type LoginRequest,
  type GalaxyTheme,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gt, desc } from "drizzle-orm";
import bcrypt from "bcrypt";
import speakeasy from "speakeasy";
import geoip from "geoip-lite";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Authentication
  authenticateUser(credentials: LoginRequest, ipAddress: string, userAgent: string): Promise<{
    user: User | null;
    requiresTwoFactor: boolean;
    isLocked: boolean;
    error?: string;
  }>;
  
  // Session management
  createSession(userId: string, ipAddress: string, userAgent: string, expiresAt: Date): Promise<string>;
  getActiveSessions(userId: string): Promise<any[]>;
  revokeSession(sessionId: string): Promise<void>;
  revokeAllSessions(userId: string): Promise<void>;
  
  // Security
  logSecurityEvent(event: Omit<SecurityEvent, "id" | "createdAt">): Promise<void>;
  getSecurityEvents(userId: string, limit?: number): Promise<SecurityEvent[]>;
  
  // Two-factor authentication
  setupTwoFactor(userId: string): Promise<{ secret: string; qrCode: string }>;
  verifyTwoFactor(userId: string, token: string): Promise<boolean>;
  enableTwoFactor(userId: string, token: string): Promise<boolean>;
  
  // Galaxy theme
  updateGalaxyTheme(userId: string, theme: GalaxyTheme): Promise<void>;
  getGalaxyTheme(userId: string): Promise<GalaxyTheme | null>;
}

export class DatabaseStorage implements IStorage {
  private readonly saltRounds = 12;
  
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, this.saltRounds);
    
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        password: hashedPassword,
      })
      .returning();
    
    await this.logSecurityEvent({
      userId: user.id,
      eventType: "user_created",
      ipAddress: null,
      userAgent: null,
      metadata: { username: user.username },
    });
    
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async authenticateUser(
    credentials: LoginRequest, 
    ipAddress: string, 
    userAgent: string
  ): Promise<{
    user: User | null;
    requiresTwoFactor: boolean;
    isLocked: boolean;
    error?: string;
  }> {
    const user = await this.getUserByUsername(credentials.username);
    
    if (!user) {
      await this.logSecurityEvent({
        userId: null,
        eventType: "failed_login",
        ipAddress,
        userAgent,
        metadata: { username: credentials.username, reason: "user_not_found" },
      });
      return { user: null, requiresTwoFactor: false, isLocked: false, error: "Invalid credentials" };
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.logSecurityEvent({
        userId: user.id,
        eventType: "login_attempt_while_locked",
        ipAddress,
        userAgent,
        metadata: { lockedUntil: user.lockedUntil },
      });
      return { user: null, requiresTwoFactor: false, isLocked: true, error: "Account is locked" };
    }

    // Verify password
    const passwordValid = await bcrypt.compare(credentials.password, user.password);
    
    if (!passwordValid) {
      const newAttempts = (user.loginAttempts || 0) + 1;
      const updates: Partial<User> = { loginAttempts: newAttempts };
      
      // Lock account after 5 failed attempts
      if (newAttempts >= 5) {
        updates.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
      }
      
      await this.updateUser(user.id, updates);
      
      await this.logSecurityEvent({
        userId: user.id,
        eventType: "failed_login",
        ipAddress,
        userAgent,
        metadata: { attempts: newAttempts },
      });
      
      return { user: null, requiresTwoFactor: false, isLocked: newAttempts >= 5, error: "Invalid credentials" };
    }

    // Check two-factor authentication
    if (user.twoFactorEnabled) {
      if (!credentials.twoFactorCode) {
        return { user, requiresTwoFactor: true, isLocked: false };
      }
      
      const twoFactorValid = await this.verifyTwoFactor(user.id, credentials.twoFactorCode);
      if (!twoFactorValid) {
        await this.logSecurityEvent({
          userId: user.id,
          eventType: "failed_2fa",
          ipAddress,
          userAgent,
          metadata: {},
        });
        return { user: null, requiresTwoFactor: false, isLocked: false, error: "Invalid two-factor code" };
      }
    }

    // Successful login - reset attempts and update last login
    await this.updateUser(user.id, {
      loginAttempts: 0,
      lockedUntil: null,
      lastLogin: new Date(),
    });

    const location = geoip.lookup(ipAddress);
    await this.logSecurityEvent({
      userId: user.id,
      eventType: "login_success",
      ipAddress,
      userAgent,
      metadata: { location: location?.city ? `${location.city}, ${location.country}` : null },
    });

    return { user, requiresTwoFactor: false, isLocked: false };
  }

  async createSession(userId: string, ipAddress: string, userAgent: string, expiresAt: Date): Promise<string> {
    const location = geoip.lookup(ipAddress);
    
    const [session] = await db
      .insert(loginSessions)
      .values({
        userId,
        ipAddress,
        userAgent,
        location: location?.city ? `${location.city}, ${location.country}` : null,
        expiresAt,
      })
      .returning();
    
    return session.id;
  }

  async getActiveSessions(userId: string): Promise<any[]> {
    return db
      .select()
      .from(loginSessions)
      .where(
        and(
          eq(loginSessions.userId, userId),
          eq(loginSessions.isActive, true),
          gt(loginSessions.expiresAt, new Date())
        )
      )
      .orderBy(desc(loginSessions.createdAt));
  }

  async revokeSession(sessionId: string): Promise<void> {
    await db
      .update(loginSessions)
      .set({ isActive: false })
      .where(eq(loginSessions.id, sessionId));
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await db
      .update(loginSessions)
      .set({ isActive: false })
      .where(eq(loginSessions.userId, userId));
  }

  async logSecurityEvent(event: Omit<SecurityEvent, "id" | "createdAt">): Promise<void> {
    await db.insert(securityEvents).values(event);
  }

  async getSecurityEvents(userId: string, limit = 50): Promise<SecurityEvent[]> {
    return db
      .select()
      .from(securityEvents)
      .where(eq(securityEvents.userId, userId))
      .orderBy(desc(securityEvents.createdAt))
      .limit(limit);
  }

  async setupTwoFactor(userId: string): Promise<{ secret: string; qrCode: string }> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const secret = speakeasy.generateSecret({
      name: `Galaxy Login (${user.username})`,
      issuer: "Galaxy VPS System",
    });

    // Store the secret temporarily (will be permanently stored when verified)
    await this.updateUser(userId, { twoFactorSecret: secret.base32 });

    return {
      secret: secret.base32,
      qrCode: secret.otpauth_url || "",
    };
  }

  async verifyTwoFactor(userId: string, token: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user?.twoFactorSecret) return false;

    return speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token,
      window: 2,
    });
  }

  async enableTwoFactor(userId: string, token: string): Promise<boolean> {
    const isValid = await this.verifyTwoFactor(userId, token);
    
    if (isValid) {
      await this.updateUser(userId, { twoFactorEnabled: true });
      await this.logSecurityEvent({
        userId,
        eventType: "2fa_enabled",
        ipAddress: null,
        userAgent: null,
        metadata: {},
      });
    }
    
    return isValid;
  }

  async updateGalaxyTheme(userId: string, theme: GalaxyTheme): Promise<void> {
    await this.updateUser(userId, { galaxyTheme: theme });
  }

  async getGalaxyTheme(userId: string): Promise<GalaxyTheme | null> {
    const user = await this.getUser(userId);
    return user?.galaxyTheme || null;
  }
}

export const storage = new DatabaseStorage();
