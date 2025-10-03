import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { loginSchema, signupSchema, magicLinkSchema, type User, type Session } from "@shared/schema";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

const JWT_SECRET = process.env.SESSION_SECRET || "your-secret-key";

// Extend Express Request type to include user and session
declare global {
  namespace Express {
    interface Request {
      user?: User;
      session?: Session;
    }
  }
}

// Middleware for JWT authentication
const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const session = await storage.getSessionByToken(token);
    
    if (!session || session.expiresAt < new Date()) {
      return res.status(401).json({ message: 'Token expired' });
    }

    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    req.session = session;
    next();
  } catch (error: any) {
    // JWT expired - return 401 for consistent handling
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    // Invalid signature or other JWT errors
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// Admin middleware
const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Audit logging middleware
const auditLog = async (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const originalSend = res.json;

  let responseBody: any;
  res.json = function (body: any) {
    responseBody = body;
    return originalSend.call(this, body);
  };

  res.on('finish', async () => {
    try {
      const duration = Date.now() - start;
      await storage.createAuditLog({
        userId: req.user?.id || null,
        method: req.method,
        endpoint: req.path,
        statusCode: res.statusCode,
        requestBody: req.method !== 'GET' ? req.body : null,
        responseBody: responseBody,
        duration,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
    }
  });

  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Apply audit logging to all API routes
  app.use('/api', auditLog);

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, name, company } = signupSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);
      
      // Create user
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        company,
      });

      // Create session
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      const session = await storage.createSession({
        userId: user.id,
        token,
        deviceInfo: req.get('User-Agent'),
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          company: user.company,
          walletAddress: user.walletAddress,
          isAdmin: user.isAdmin,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Signup error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user || !user.password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Create session
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      const session = await storage.createSession({
        userId: user.id,
        token,
        deviceInfo: req.get('User-Agent'),
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          company: user.company,
          walletAddress: user.walletAddress,
          isAdmin: user.isAdmin,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/magic-link", async (req, res) => {
    try {
      const { email } = magicLinkSchema.parse(req.body);
      
      // Create magic link token
      const token = randomUUID();
      await storage.createMagicLink({
        email,
        token,
        used: false,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      });

      // In a real app, you would send this via email
      // For now, we'll just return success
      res.json({
        success: true,
        message: "Magic link sent to your email",
        // In development, return the token for testing
        ...(process.env.NODE_ENV === "development" && { token }),
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Magic link error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/verify-magic-link", async (req, res) => {
    try {
      const { token } = req.body;
      
      const magicLink = await storage.getMagicLinkByToken(token);
      if (!magicLink || magicLink.used || magicLink.expiresAt < new Date()) {
        return res.status(400).json({ message: "Invalid or expired magic link" });
      }

      // Mark magic link as used
      await storage.useMagicLink(magicLink.id);

      // Get or create user
      let user = await storage.getUserByEmail(magicLink.email);
      if (!user) {
        user = await storage.createUser({
          email: magicLink.email,
          name: magicLink.email.split('@')[0], // Default name
        });
      }

      // Create session
      const sessionToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      const session = await storage.createSession({
        userId: user.id,
        token: sessionToken,
        deviceInfo: req.get('User-Agent'),
        ipAddress: req.ip,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      });

      res.json({
        success: true,
        token: sessionToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          company: user.company,
          walletAddress: user.walletAddress,
          isAdmin: user.isAdmin,
        },
      });
    } catch (error) {
      console.error("Magic link verification error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", authenticateToken, async (req, res) => {
    try {
      await storage.deleteSession(req.session!.id);
      res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Protected routes
  app.get("/api/user/profile", authenticateToken, async (req, res) => {
    const user = req.user!;
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      company: user.company,
      walletAddress: user.walletAddress,
      isAdmin: user.isAdmin,
      memberSince: user.createdAt,
    });
  });

  app.patch("/api/user/profile", authenticateToken, async (req, res) => {
    try {
      const { name, company } = req.body;
      const updatedUser = await storage.updateUser(req.user!.id, { name, company });
      
      res.json({
        success: true,
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          company: updatedUser.company,
          walletAddress: updatedUser.walletAddress,
          isAdmin: updatedUser.isAdmin,
        },
      });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/user/wallet", authenticateToken, async (req, res) => {
    try {
      const { walletAddress } = req.body;
      const updatedUser = await storage.updateUser(req.user!.id, { walletAddress });
      
      res.json({
        success: true,
        walletAddress: updatedUser.walletAddress,
      });
    } catch (error) {
      console.error("Wallet update error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/user/sessions", authenticateToken, async (req, res) => {
    try {
      const sessions = await storage.getUserSessions(req.user!.id);
      res.json({ sessions });
    } catch (error) {
      console.error("Sessions fetch error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/user/sessions/:sessionId", authenticateToken, async (req, res) => {
    try {
      const { sessionId } = req.params;
      await storage.deleteSession(sessionId);
      res.json({ success: true, message: "Session revoked successfully" });
    } catch (error) {
      console.error("Session revocation error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Dashboard data
  app.get("/api/dashboard/stats", authenticateToken, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats(req.user!.id);
      res.json(stats);
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/dashboard/activity", authenticateToken, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const activity = await storage.getRecentActivity(req.user!.id, limit);
      res.json({ activity });
    } catch (error) {
      console.error("Activity fetch error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin routes
  app.get("/api/admin/audit-logs", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const logs = await storage.getAuditLogs(page, limit);
      res.json({ logs });
    } catch (error) {
      console.error("Audit logs fetch error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
