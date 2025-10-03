import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { loginSchema, signupSchema, magicLinkSchema, outboundClickRequestSchema, attributionClickRequestSchema, attributionConversionRequestSchema, type User, type Session } from "@shared/schema";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { nanoid } from "nanoid";
import Papa from "papaparse";

const JWT_SECRET = process.env.SESSION_SECRET || "your-secret-key";

// Helper function to extract client IP address
function getClientIp(req: Request): string {
  // Try x-forwarded-for header first (set by proxies/CDNs)
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const firstIp = ips.split(',')[0].trim();
    if (firstIp && firstIp !== 'unknown') {
      return firstIp;
    }
  }
  
  // Fall back to req.ip (works with trust proxy enabled)
  if (req.ip && req.ip !== '::1' && req.ip !== '127.0.0.1') {
    return req.ip;
  }
  
  // Last resort: use a combination of headers as a fingerprint
  const userAgent = req.headers['user-agent'] || '';
  const acceptLang = req.headers['accept-language'] || '';
  const fingerprint = `${userAgent}-${acceptLang}`.substring(0, 100);
  return `fp:${fingerprint}`;
}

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

// Helper function to generate unique slug
function generateSlug(base?: string): string {
  const random = Math.random().toString(36).substring(2, 8);
  const cleanBase = (base || 'wall').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `${cleanBase}-${random}`;
}

// Plan limits
const PLAN_LIMITS = {
  free: { walls: 1, posts: 5 },
  creator: { walls: Infinity, posts: 100 },
  pro: { walls: Infinity, posts: Infinity },
};

export async function registerRoutes(app: Express): Promise<Server> {

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, name } = signupSchema.parse(req.body);
      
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
      });

      // Auto-create default wall for new user
      const defaultSlug = generateSlug(name || 'my-wall');
      await storage.createWall({
        userId: user.id,
        slug: defaultSlug,
        title: `${name}'s Wall`,
        theme: 'light',
        layout: 'grid',
        isPublished: true,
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
          plan: user.plan,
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

  // Public Embed API (no auth required)
  app.get("/api/embed/:slug", async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall || !wall.isPublished) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Get wall owner to include plan information
      const owner = await storage.getUserById(wall.userId);
      if (!owner) {
        return res.status(404).json({ message: "Wall owner not found" });
      }

      // Get wall posts
      const wallPosts = await storage.getWallPosts(wall.id);
      
      res.json({ 
        ...wall,
        posts: wallPosts,
        ownerPlan: owner.plan // Include plan for free tier branding
      });
    } catch (error) {
      console.error("Get embed wall error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Wall API Routes
  app.get("/api/walls", authenticateToken, async (req, res) => {
    try {
      const walls = await storage.getUserWalls(req.user!.id);
      res.json({ walls });
    } catch (error) {
      console.error("Get walls error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/walls/:slug", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall) {
        return res.status(404).json({ message: "Wall not found" });
      }
      if (wall.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      res.json({ wall });
    } catch (error) {
      console.error("Get wall error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/walls", authenticateToken, async (req, res) => {
    try {
      const { title, name, theme, layout } = req.body;
      
      // Use title or name, fallback to default
      const wallTitle = title || name || "My Wall";
      
      // Check plan limits
      const wallCount = await storage.getWallCount(req.user!.id);
      const limit = PLAN_LIMITS[req.user!.plan as keyof typeof PLAN_LIMITS]?.walls || 1;
      if (wallCount >= limit) {
        return res.status(403).json({ 
          message: "Wall limit reached", 
          limit,
          upgrade: true 
        });
      }

      const slug = generateSlug(wallTitle);
      const wall = await storage.createWall({
        userId: req.user!.id,
        slug,
        title: wallTitle,
        theme: theme || 'light',
        layout: layout || 'grid',
        isPublished: true,
      });

      res.json({ success: true, wall });
    } catch (error) {
      console.error("Create wall error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/walls/:id", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWall(req.params.id);
      if (!wall || wall.userId !== req.user!.id) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const updates = req.body;
      const updatedWall = await storage.updateWall(req.params.id, updates);
      res.json({ success: true, wall: updatedWall });
    } catch (error) {
      console.error("Update wall error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/walls/:id", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWall(req.params.id);
      if (!wall || wall.userId !== req.user!.id) {
        return res.status(404).json({ message: "Wall not found" });
      }

      await storage.deleteWall(req.params.id);
      res.json({ success: true, message: "Wall deleted" });
    } catch (error) {
      console.error("Delete wall error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Engagement API Routes (Public - no auth required)
  app.post("/api/walls/slug/:slug/fire", async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall || !wall.isPublished) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const ipAddress = getClientIp(req);
      const result = await storage.incrementHeat(wall.id, ipAddress);
      
      if (result.alreadyRecorded) {
        return res.json({ 
          success: false, 
          alreadyRecorded: true,
          heatCount: result.wall?.heatCount || 0,
          message: "Already added fire today"
        });
      }
      
      res.json({ 
        success: true, 
        heatCount: result.wall?.heatCount || 0,
        message: "🔥 Added! Thanks!"
      });
    } catch (error) {
      console.error("Add fire error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/walls/slug/:slug/view", async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall || !wall.isPublished) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const ipAddress = getClientIp(req);
      const result = await storage.incrementView(wall.id, ipAddress);
      
      res.json({ 
        success: result.success,
        alreadyRecorded: result.alreadyRecorded,
        viewCount: result.wall?.viewCount || 0
      });
    } catch (error) {
      console.error("Track view error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Track outbound click (when user clicks on post source link)
  app.post("/api/walls/slug/:slug/outbound-click", async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall || !wall.isPublished) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Validate request body
      const { postId } = outboundClickRequestSchema.parse(req.body);

      // If postId is provided, verify it exists and belongs to this wall
      if (postId) {
        const wallPosts = await storage.getWallPosts(wall.id);
        const postBelongsToWall = wallPosts.some(wp => wp.postId === postId);
        
        if (!postBelongsToWall) {
          return res.status(400).json({ message: "Post not found on this wall" });
        }
      }

      const ipAddress = getClientIp(req);
      const userAgent = req.get('User-Agent') || null;

      await storage.trackOutboundClick({
        wallId: wall.id,
        postId: postId || null,
        ipAddress,
        userAgent,
      });
      
      res.json({ success: true });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Track outbound click error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Attribution API Routes (Public - no auth required)
  app.post("/api/attribution/click", async (req, res) => {
    try {
      const data = attributionClickRequestSchema.parse(req.body);
      
      // Get wall by slug
      const wall = await storage.getWallBySlug(data.wallSlug);
      if (!wall || !wall.isPublished) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Generate session token
      const sessionToken = nanoid(32);
      
      // Track click with 24h expiry
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);
      
      const ipAddress = getClientIp(req);
      const userAgent = req.headers['user-agent'] || '';
      
      await storage.trackAttributionClick({
        wallId: wall.id,
        sessionToken,
        ipAddress,
        userAgent,
        clickedAt: new Date(),
        expiresAt,
      });

      // Return session token for client to store
      res.json({ 
        success: true, 
        sessionToken,
        wallSlug: data.wallSlug,
        expiresAt: expiresAt.toISOString()
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Attribution click error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/attribution/conversion", async (req, res) => {
    try {
      const data = attributionConversionRequestSchema.parse(req.body);
      
      // Get wall by slug
      const wall = await storage.getWallBySlug(data.wallSlug);
      if (!wall) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Get latest click for this session within 24h
      const click = await storage.getLatestClick(data.sessionToken, wall.id);
      if (!click) {
        return res.status(404).json({ message: "No attribution click found or expired" });
      }

      // Convert subtotal to cents
      const subtotalCents = Math.round(data.subtotal * 100);
      
      // Record conversion with deduplication by orderId
      const order = await storage.recordConversion({
        orderId: data.orderId,
        wallId: wall.id,
        sessionToken: data.sessionToken,
        subtotalCents,
        currency: data.currency || "USD",
        purchasedAt: data.purchasedAt ? new Date(data.purchasedAt) : new Date(),
        rawPayload: req.body,
      });

      if (!order) {
        return res.json({ 
          success: false, 
          message: "Order already attributed",
          alreadyRecorded: true 
        });
      }

      res.json({ 
        success: true, 
        message: "Conversion attributed successfully",
        orderId: data.orderId
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Attribution conversion error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/walls/:id/metrics", authenticateToken, async (req, res) => {
    try {
      const wallId = req.params.id;
      const wall = await storage.getWall(wallId);
      
      if (!wall) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Verify user owns the wall
      if (wall.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get date range from query params (default to 30 days)
      const daysParam = req.query.days ? parseInt(req.query.days as string) : 30;
      const days = [7, 30].includes(daysParam) ? daysParam : 30;
      
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Get metrics
      const metrics = await storage.getWallMetrics(wallId, startDate, endDate);
      const outboundClicks = await storage.getWallOutboundClickCount(wallId, startDate, endDate);

      // Apply plan-based gating
      const userPlan = req.user!.plan || "free";
      
      if (userPlan === "free") {
        return res.status(403).json({
          message: "Upgrade to Creator or Pro to access attribution metrics"
        });
      }

      if (userPlan === "creator") {
        // Creator: Only CTA clicks and outbound clicks
        return res.json({
          clicks: metrics.totalClicks,
          outboundClicks: outboundClicks
        });
      }

      // Pro plan - full metrics including outbound clicks
      res.json({
        clicks: metrics.totalClicks,
        conversions: metrics.totalConversions,
        revenueCents: metrics.totalRevenueCents,
        outboundClicks: outboundClicks
      });
    } catch (error) {
      console.error("Get wall metrics error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Post API Routes
  app.get("/api/posts", authenticateToken, async (req, res) => {
    try {
      const posts = await storage.getUserPosts(req.user!.id);
      res.json({ posts });
    } catch (error) {
      console.error("Get posts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/posts", authenticateToken, async (req, res) => {
    try {
      const { imageUrl, content, author, source, sourceUrl, productTag, wallId } = req.body;
      
      // Check post limit for the wall
      if (wallId) {
        const postCount = await storage.getPostCount(wallId);
        const limit = PLAN_LIMITS[req.user!.plan as keyof typeof PLAN_LIMITS]?.posts || 5;
        if (postCount >= limit) {
          return res.status(403).json({ 
            message: "Post limit reached", 
            limit,
            upgrade: true 
          });
        }
      }

      const post = await storage.createPost({
        userId: req.user!.id,
        imageUrl,
        content,
        author,
        source,
        sourceUrl,
        productTag,
        isApproved: true,
      });

      // Add to wall if specified
      if (wallId) {
        await storage.addPostToWall(wallId, post.id);
      }

      res.json({ success: true, post });
    } catch (error) {
      console.error("Create post error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/posts/:id", authenticateToken, async (req, res) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post || post.userId !== req.user!.id) {
        return res.status(404).json({ message: "Post not found" });
      }

      const updates = req.body;
      const updatedPost = await storage.updatePost(req.params.id, updates);
      res.json({ success: true, post: updatedPost });
    } catch (error) {
      console.error("Update post error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/posts/:id", authenticateToken, async (req, res) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post || post.userId !== req.user!.id) {
        return res.status(404).json({ message: "Post not found" });
      }

      await storage.deletePost(req.params.id);
      res.json({ success: true, message: "Post deleted" });
    } catch (error) {
      console.error("Delete post error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Get posts for a specific wall
  app.get("/api/walls/:wallId/posts", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWall(req.params.wallId);
      if (!wall || wall.userId !== req.user!.id) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const wallPosts = await storage.getWallPosts(req.params.wallId);
      res.json({ posts: wallPosts });
    } catch (error) {
      console.error("Get wall posts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Pending Posts / Moderation Queue API
  app.get("/api/pending-posts", authenticateToken, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const pendingPosts = await storage.getUserPendingPosts(req.user!.id, status);
      res.json({ pendingPosts });
    } catch (error) {
      console.error("Get pending posts error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/pending-posts/:id/approve", authenticateToken, async (req, res) => {
    try {
      const pendingPost = await storage.getPendingPost(req.params.id);
      if (!pendingPost || pendingPost.userId !== req.user!.id) {
        return res.status(404).json({ message: "Pending post not found" });
      }

      const result = await storage.approvePendingPost(req.params.id);
      if (!result.success) {
        return res.status(400).json({ message: "Failed to approve post" });
      }

      res.json({ success: true, post: result.post });
    } catch (error) {
      console.error("Approve pending post error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/pending-posts/:id/reject", authenticateToken, async (req, res) => {
    try {
      const pendingPost = await storage.getPendingPost(req.params.id);
      if (!pendingPost || pendingPost.userId !== req.user!.id) {
        return res.status(404).json({ message: "Pending post not found" });
      }

      const result = await storage.rejectPendingPost(req.params.id);
      res.json({ success: result.success });
    } catch (error) {
      console.error("Reject pending post error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/pending-posts/bulk-approve", authenticateToken, async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids)) {
        return res.status(400).json({ message: "Invalid request - ids must be an array" });
      }

      // Verify all posts belong to the user
      for (const id of ids) {
        const pendingPost = await storage.getPendingPost(id);
        if (!pendingPost || pendingPost.userId !== req.user!.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const approvedCount = await storage.bulkApprovePendingPosts(ids);
      res.json({ success: true, approvedCount });
    } catch (error) {
      console.error("Bulk approve error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/pending-posts/bulk-reject", authenticateToken, async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids)) {
        return res.status(400).json({ message: "Invalid request - ids must be an array" });
      }

      // Verify all posts belong to the user
      for (const id of ids) {
        const pendingPost = await storage.getPendingPost(id);
        if (!pendingPost || pendingPost.userId !== req.user!.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const rejectedCount = await storage.bulkRejectPendingPosts(ids);
      res.json({ success: true, rejectedCount });
    } catch (error) {
      console.error("Bulk reject error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // CSV Import endpoint
  const csvRowSchema = z.object({
    author: z.string().optional(),
    content: z.string().optional(),
    image_url: z.string().url().optional().or(z.literal('')),
    product_tag: z.string().optional(),
    source: z.string().optional().default("csv_import"),
  });

  // Helper to normalize CSV row (convert empty strings to undefined)
  const normalizeRow = (row: any) => ({
    author: row.author?.trim() || undefined,
    content: row.content?.trim() || undefined,
    image_url: row.image_url?.trim() || undefined,
    product_tag: row.product_tag?.trim() || undefined,
    source: row.source?.trim() || undefined,
  });

  app.post("/api/pending-posts/import-csv", authenticateToken, async (req, res) => {
    try {
      const { csvData } = req.body;
      if (!csvData || typeof csvData !== 'string') {
        return res.status(400).json({ message: "CSV data is required" });
      }

      // Parse CSV using papaparse
      const parsed = Papa.parse(csvData, {
        header: true,
        skipEmptyLines: true,
      });

      if (parsed.errors.length > 0) {
        return res.status(400).json({ 
          message: "CSV parsing error",
          errors: parsed.errors.slice(0, 5)
        });
      }

      const rows = parsed.data as any[];
      if (rows.length === 0) {
        return res.status(400).json({ message: "CSV file is empty" });
      }

      const validRows = [];
      const errors = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          const normalized = normalizeRow(row);
          const validated = csvRowSchema.parse(normalized);
          validRows.push(validated);
        } catch (err) {
          errors.push({ row: i + 1, error: err instanceof Error ? err.message : "Validation error" });
        }
      }

      // Create pending posts for valid rows
      const createdIds = [];
      for (const row of validRows) {
        try {
          const pendingPost = await storage.createPendingPost({
            userId: req.user!.id,
            source: row.source || "csv_import",
            author: row.author,
            content: row.content,
            imageUrl: row.image_url && row.image_url !== '' ? row.image_url : undefined,
            productTag: row.product_tag,
            status: "pending",
          });
          createdIds.push(pendingPost.id);
        } catch (err) {
          errors.push({ row: row, error: "Failed to create post" });
        }
      }

      res.json({
        success: true,
        imported: createdIds.length,
        errors: errors.length,
        errorDetails: errors.slice(0, 10),
      });
    } catch (error) {
      console.error("CSV import error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Wall customization endpoints
  app.get("/api/walls/:wallId/customization", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWall(req.params.wallId);
      if (!wall || wall.userId !== req.user!.id) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const customization = await storage.getWallCustomization(req.params.wallId);
      res.json({ customization: customization || null });
    } catch (error) {
      console.error("Get customization error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Public customization endpoint (for embed pages)
  app.get("/api/walls/slug/:slug/customization", async (req, res) => {
    try {
      const wall = await storage.getWallBySlug(req.params.slug);
      if (!wall) {
        return res.status(404).json({ message: "Wall not found" });
      }

      const customization = await storage.getWallCustomization(wall.id);
      res.json({ customization: customization || null });
    } catch (error) {
      console.error("Get public customization error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/walls/:wallId/customization", authenticateToken, async (req, res) => {
    try {
      const wall = await storage.getWall(req.params.wallId);
      if (!wall || wall.userId !== req.user!.id) {
        return res.status(404).json({ message: "Wall not found" });
      }

      // Plan-based feature gating
      const userPlan = req.user!.plan || "free";
      
      // Only Creator+ users can customize colors and fonts
      if (userPlan === "free") {
        return res.status(403).json({ message: "Customization requires Creator or Pro plan" });
      }

      // Only Pro users can remove branding and use custom CSS
      if ((req.body.removeBranding || req.body.customCss) && userPlan !== "pro") {
        return res.status(403).json({ message: "Removing branding and custom CSS require Pro plan" });
      }

      const customization = await storage.updateWallCustomization(req.params.wallId, req.body);
      res.json({ customization });
    } catch (error) {
      console.error("Update customization error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
