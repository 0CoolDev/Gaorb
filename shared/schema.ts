import { sql } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  timestamp, 
  boolean, 
  integer, 
  jsonb,
  index 
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Enhanced users table for VPS/server login system
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  
  // Galaxy theme customization
  galaxyTheme: jsonb("galaxy_theme").$type<{
    primaryColor: string;
    secondaryColor: string;
    particleDensity: number;
    rotationSpeed: number;
    bloomIntensity: number;
  }>().default({
    primaryColor: "#c8a6ff",
    secondaryColor: "#7aa2ff", 
    particleDensity: 6000,
    rotationSpeed: 1.0,
    bloomIntensity: 0.9
  }),
  
  // Security settings
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorSecret: text("two_factor_secret"),
  lastLogin: timestamp("last_login"),
  loginAttempts: integer("login_attempts").default(0),
  lockedUntil: timestamp("locked_until"),
  
  // Server access permissions
  serverPermissions: jsonb("server_permissions").$type<{
    vps: boolean;
    cloudStorage: boolean;
    email: boolean;
    database: boolean;
    admin: boolean;
  }>().default({
    vps: false,
    cloudStorage: false,
    email: false,
    database: false,
    admin: false
  }),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Login sessions with enhanced tracking
export const loginSessions = pgTable("login_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent"),
  location: text("location"),
  isActive: boolean("is_active").default(true),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Security events log
export const securityEvents = pgTable("security_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  eventType: text("event_type").notNull(), // login, logout, failed_login, 2fa_attempt, etc.
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas for validation
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  firstName: true,
  lastName: true,
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  twoFactorCode: z.string().optional(),
  rememberMe: z.boolean().optional(),
});

export const galaxyThemeSchema = z.object({
  primaryColor: z.string(),
  secondaryColor: z.string(),
  particleDensity: z.number().min(1000).max(20000),
  rotationSpeed: z.number().min(0.1).max(3.0),
  bloomIntensity: z.number().min(0.1).max(2.0),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type LoginRequest = z.infer<typeof loginSchema>;
export type GalaxyTheme = z.infer<typeof galaxyThemeSchema>;
export type SecurityEvent = typeof securityEvents.$inferSelect;
