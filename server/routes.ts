import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { loginSchema, insertUserSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication endpoints
  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = loginSchema.parse(req.body);
      const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || 'unknown';
      
      const result = await storage.authenticateUser(body, ipAddress, userAgent);
      
      if (result.user && !result.requiresTwoFactor && !result.isLocked) {
        // Create session
        const expiresAt = new Date(Date.now() + (body.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000));
        const sessionId = await storage.createSession(result.user.id, ipAddress, userAgent, expiresAt);
        
        // Set session cookie
        res.cookie('session_id', sessionId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: body.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
          sameSite: 'strict'
        });
      }
      
      res.json({
        user: result.user ? {
          id: result.user.id,
          username: result.user.username,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          profileImageUrl: result.user.profileImageUrl,
          galaxyTheme: result.user.galaxyTheme,
          serverPermissions: result.user.serverPermissions,
          twoFactorEnabled: result.user.twoFactorEnabled,
          lastLogin: result.user.lastLogin
        } : null,
        requiresTwoFactor: result.requiresTwoFactor,
        isLocked: result.isLocked,
        error: result.error
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(400).json({ 
        user: null, 
        requiresTwoFactor: false, 
        isLocked: false,
        error: error instanceof z.ZodError ? 'Invalid input' : 'Authentication failed' 
      });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(body.username);
      if (existingUser) {
        return res.status(400).json({ error: 'Username already exists' });
      }
      
      if (body.email) {
        const existingEmail = await storage.getUserByEmail(body.email);
        if (existingEmail) {
          return res.status(400).json({ error: 'Email already exists' });
        }
      }
      
      const user = await storage.createUser(body);
      
      res.status(201).json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
          galaxyTheme: user.galaxyTheme,
          serverPermissions: user.serverPermissions
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({ 
        error: error instanceof z.ZodError ? 'Invalid input' : 'Registration failed' 
      });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (sessionId) {
        await storage.revokeSession(sessionId);
      }
      
      res.clearCookie('session_id');
      res.json({ success: true });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Logout failed' });
    }
  });

  // Two-factor authentication endpoints
  app.post('/api/auth/2fa/setup', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // TODO: Verify session and get user ID
      const userId = req.body.userId; // This should come from session verification
      
      const { secret, qrCode } = await storage.setupTwoFactor(userId);
      res.json({ secret, qrCode });
    } catch (error) {
      console.error('2FA setup error:', error);
      res.status(500).json({ error: '2FA setup failed' });
    }
  });

  app.post('/api/auth/2fa/enable', async (req, res) => {
    try {
      const { userId, token } = req.body;
      
      const success = await storage.enableTwoFactor(userId, token);
      if (success) {
        res.json({ success: true });
      } else {
        res.status(400).json({ error: 'Invalid token' });
      }
    } catch (error) {
      console.error('2FA enable error:', error);
      res.status(500).json({ error: '2FA enable failed' });
    }
  });

  // User profile endpoints
  app.get('/api/user/profile', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // TODO: Implement session verification to get user ID
      const userId = 'placeholder'; // This should come from session verification
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        galaxyTheme: user.galaxyTheme,
        serverPermissions: user.serverPermissions,
        twoFactorEnabled: user.twoFactorEnabled,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      });
    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  });

  app.put('/api/user/galaxy-theme', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // TODO: Implement session verification to get user ID
      const userId = 'placeholder'; // This should come from session verification
      
      await storage.updateGalaxyTheme(userId, req.body);
      res.json({ success: true });
    } catch (error) {
      console.error('Theme update error:', error);
      res.status(500).json({ error: 'Failed to update theme' });
    }
  });

  // Security endpoints
  app.get('/api/user/sessions', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // TODO: Implement session verification to get user ID
      const userId = 'placeholder'; // This should come from session verification
      
      const sessions = await storage.getActiveSessions(userId);
      res.json({ sessions });
    } catch (error) {
      console.error('Sessions fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch sessions' });
    }
  });

  app.delete('/api/user/sessions/:sessionId', async (req, res) => {
    try {
      await storage.revokeSession(req.params.sessionId);
      res.json({ success: true });
    } catch (error) {
      console.error('Session revoke error:', error);
      res.status(500).json({ error: 'Failed to revoke session' });
    }
  });

  app.get('/api/user/security-events', async (req, res) => {
    try {
      const sessionId = req.cookies.session_id;
      if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      // TODO: Implement session verification to get user ID
      const userId = 'placeholder'; // This should come from session verification
      const limit = parseInt(req.query.limit as string) || 50;
      
      const events = await storage.getSecurityEvents(userId, limit);
      res.json({ events });
    } catch (error) {
      console.error('Security events fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch security events' });
    }
  });

  // Server status endpoint
  app.get('/api/server/status', (req, res) => {
    res.json({
      status: 'online',
      timestamp: new Date().toISOString(),
      services: {
        vps: true,
        cloudStorage: true,
        email: true,
        database: true
      }
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}