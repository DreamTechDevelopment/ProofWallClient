import { 
  users, 
  sessions, 
  magicLinks, 
  walls,
  posts,
  wallPosts,
  engagementEvents,
  attributionClicks,
  attributedOrders,
  outboundClicks,
  pendingPosts,
  wallCustomization,
  type User, 
  type InsertUser, 
  type Session, 
  type InsertSession,
  type MagicLink,
  type InsertMagicLink,
  type Wall,
  type InsertWall,
  type Post,
  type InsertPost,
  type WallPost,
  type InsertWallPost,
  type EngagementEvent,
  type InsertEngagementEvent,
  type AttributionClick,
  type InsertAttributionClick,
  type AttributedOrder,
  type InsertAttributedOrder,
  type OutboundClick,
  type InsertOutboundClick,
  type PendingPost,
  type InsertPendingPost,
  type WallCustomization,
  type InsertWallCustomization
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, count, sql } from "drizzle-orm";

// ProofWall storage interface
export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;

  // Session methods
  getSessionByToken(token: string): Promise<Session | undefined>;
  createSession(session: InsertSession): Promise<Session>;
  getUserSessions(userId: string): Promise<Session[]>;
  deleteSession(sessionId: string): Promise<void>;

  // Magic link methods
  getMagicLinkByToken(token: string): Promise<MagicLink | undefined>;
  createMagicLink(magicLink: InsertMagicLink): Promise<MagicLink>;
  useMagicLink(id: string): Promise<void>;

  // Wall methods
  getWall(id: string): Promise<Wall | undefined>;
  getWallBySlug(slug: string): Promise<Wall | undefined>;
  getUserWalls(userId: string): Promise<Wall[]>;
  createWall(wall: InsertWall): Promise<Wall>;
  updateWall(id: string, updates: Partial<InsertWall>): Promise<Wall>;
  deleteWall(id: string): Promise<void>;
  getWallCount(userId: string): Promise<number>;
  incrementHeat(wallId: string, ipAddress: string): Promise<{ success: boolean; wall?: Wall; alreadyRecorded?: boolean }>;
  incrementView(wallId: string, ipAddress: string): Promise<{ success: boolean; wall?: Wall; alreadyRecorded?: boolean }>;
  recordEngagementEvent(event: InsertEngagementEvent): Promise<EngagementEvent | null>;

  // Post methods
  getPost(id: string): Promise<Post | undefined>;
  getUserPosts(userId: string): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, updates: Partial<InsertPost>): Promise<Post>;
  deletePost(id: string): Promise<void>;

  // Wall-Post relationship methods
  addPostToWall(wallId: string, postId: string): Promise<WallPost>;
  removePostFromWall(wallId: string, postId: string): Promise<void>;
  getWallPosts(wallId: string): Promise<(WallPost & { post: Post })[]>;
  getPostCount(wallId: string): Promise<number>;

  // Attribution methods
  trackAttributionClick(click: InsertAttributionClick): Promise<AttributionClick>;
  getLatestClick(sessionToken: string, wallId: string): Promise<AttributionClick | undefined>;
  recordConversion(order: InsertAttributedOrder): Promise<AttributedOrder | null>;
  getWallMetrics(wallId: string, startDate: Date, endDate: Date): Promise<{
    totalClicks: number;
    totalConversions: number;
    totalRevenueCents: number;
    conversionRate: number;
  }>;
  cleanupExpiredClicks(): Promise<void>;

  // Outbound click tracking methods
  trackOutboundClick(click: InsertOutboundClick): Promise<OutboundClick>;
  getWallOutboundClickCount(wallId: string, startDate?: Date, endDate?: Date): Promise<number>;

  // Pending posts / moderation queue methods
  createPendingPost(post: InsertPendingPost): Promise<PendingPost>;
  getUserPendingPosts(userId: string, status?: string): Promise<PendingPost[]>;
  getPendingPost(id: string): Promise<PendingPost | undefined>;
  updatePendingPostStatus(id: string, status: string): Promise<PendingPost>;
  approvePendingPost(id: string): Promise<{ success: boolean; post?: Post }>;
  rejectPendingPost(id: string): Promise<{ success: boolean }>;
  bulkApprovePendingPosts(ids: string[]): Promise<number>;
  bulkRejectPendingPosts(ids: string[]): Promise<number>;

  // Wall customization methods
  getWallCustomization(wallId: string): Promise<WallCustomization | undefined>;
  createWallCustomization(customization: InsertWallCustomization): Promise<WallCustomization>;
  updateWallCustomization(wallId: string, updates: Partial<InsertWallCustomization>): Promise<WallCustomization>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.getUser(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Session methods
  async getSessionByToken(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token));
    return session || undefined;
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const [session] = await db
      .insert(sessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getUserSessions(userId: string): Promise<Session[]> {
    const userSessions = await db
      .select()
      .from(sessions)
      .where(and(
        eq(sessions.userId, userId),
        gte(sessions.expiresAt, new Date())
      ))
      .orderBy(desc(sessions.createdAt));
    
    return userSessions;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  }

  // Magic link methods
  async getMagicLinkByToken(token: string): Promise<MagicLink | undefined> {
    const [magicLink] = await db
      .select()
      .from(magicLinks)
      .where(eq(magicLinks.token, token));
    return magicLink || undefined;
  }

  async createMagicLink(insertMagicLink: InsertMagicLink): Promise<MagicLink> {
    const [magicLink] = await db
      .insert(magicLinks)
      .values(insertMagicLink)
      .returning();
    return magicLink;
  }

  async useMagicLink(id: string): Promise<void> {
    await db
      .update(magicLinks)
      .set({ used: true })
      .where(eq(magicLinks.id, id));
  }

  // Wall methods
  async getWall(id: string): Promise<Wall | undefined> {
    const [wall] = await db.select().from(walls).where(eq(walls.id, id));
    return wall || undefined;
  }

  async getWallBySlug(slug: string): Promise<Wall | undefined> {
    const [wall] = await db.select().from(walls).where(eq(walls.slug, slug));
    return wall || undefined;
  }

  async getUserWalls(userId: string): Promise<Wall[]> {
    const userWalls = await db
      .select()
      .from(walls)
      .where(eq(walls.userId, userId))
      .orderBy(desc(walls.createdAt));
    return userWalls;
  }

  async createWall(insertWall: InsertWall): Promise<Wall> {
    const [wall] = await db
      .insert(walls)
      .values(insertWall)
      .returning();
    return wall;
  }

  async updateWall(id: string, updates: Partial<InsertWall>): Promise<Wall> {
    // Prevent userId reassignment for security
    const {userId, ...safeUpdates} = updates;
    const [wall] = await db
      .update(walls)
      .set({ ...safeUpdates, updatedAt: new Date() })
      .where(eq(walls.id, id))
      .returning();
    return wall;
  }

  async deleteWall(id: string): Promise<void> {
    await db.delete(walls).where(eq(walls.id, id));
  }

  async getWallCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(walls)
      .where(eq(walls.userId, userId));
    return result?.count || 0;
  }

  async recordEngagementEvent(event: InsertEngagementEvent): Promise<EngagementEvent | null> {
    try {
      const [engagementEvent] = await db
        .insert(engagementEvents)
        .values(event)
        .returning();
      return engagementEvent;
    } catch (error: any) {
      // Unique constraint violation means already recorded
      if (error.code === '23505') {
        return null;
      }
      throw error;
    }
  }

  async incrementHeat(wallId: string, ipAddress: string): Promise<{ success: boolean; wall?: Wall; alreadyRecorded?: boolean }> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Use transaction to ensure atomicity
    return await db.transaction(async (tx) => {
      // Try to record the engagement event using ON CONFLICT to avoid aborting transaction
      const result = await tx
        .insert(engagementEvents)
        .values({
          wallId,
          eventType: 'fire',
          ipAddress,
          eventDate: today,
        })
        .onConflictDoNothing()
        .returning();
      
      // If no rows returned, the event already exists (conflict)
      if (result.length === 0) {
        const [wall] = await tx.select().from(walls).where(eq(walls.id, wallId));
        return { success: false, alreadyRecorded: true, wall };
      }
      
      // Increment the heat count
      const [wall] = await tx
        .update(walls)
        .set({ 
          heatCount: sql`${walls.heatCount} + 1`,
          updatedAt: new Date() 
        })
        .where(eq(walls.id, wallId))
        .returning();
      
      return { success: true, wall };
    });
  }

  async incrementView(wallId: string, ipAddress: string): Promise<{ success: boolean; wall?: Wall; alreadyRecorded?: boolean }> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Use transaction to ensure atomicity
    return await db.transaction(async (tx) => {
      // Try to record the engagement event using ON CONFLICT to avoid aborting transaction
      const result = await tx
        .insert(engagementEvents)
        .values({
          wallId,
          eventType: 'view',
          ipAddress,
          eventDate: today,
        })
        .onConflictDoNothing()
        .returning();
      
      // If no rows returned, the event already exists (conflict)
      if (result.length === 0) {
        const [wall] = await tx.select().from(walls).where(eq(walls.id, wallId));
        return { success: false, alreadyRecorded: true, wall };
      }
      
      // Increment the view count
      const [wall] = await tx
        .update(walls)
        .set({ 
          viewCount: sql`${walls.viewCount} + 1`,
          updatedAt: new Date() 
        })
        .where(eq(walls.id, wallId))
        .returning();
      
      return { success: true, wall };
    });
  }

  // Post methods
  async getPost(id: string): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post || undefined;
  }

  async getUserPosts(userId: string): Promise<Post[]> {
    const userPosts = await db
      .select()
      .from(posts)
      .where(eq(posts.userId, userId))
      .orderBy(desc(posts.createdAt));
    return userPosts;
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const [post] = await db
      .insert(posts)
      .values(insertPost)
      .returning();
    return post;
  }

  async updatePost(id: string, updates: Partial<InsertPost>): Promise<Post> {
    // Prevent userId reassignment for security
    const {userId, ...safeUpdates} = updates;
    const [post] = await db
      .update(posts)
      .set({ ...safeUpdates, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return post;
  }

  async deletePost(id: string): Promise<void> {
    await db.delete(posts).where(eq(posts.id, id));
  }

  // Wall-Post relationship methods
  async addPostToWall(wallId: string, postId: string): Promise<WallPost> {
    const [wallPost] = await db
      .insert(wallPosts)
      .values({ wallId, postId })
      .returning();
    return wallPost;
  }

  async removePostFromWall(wallId: string, postId: string): Promise<void> {
    await db
      .delete(wallPosts)
      .where(and(
        eq(wallPosts.wallId, wallId),
        eq(wallPosts.postId, postId)
      ));
  }

  async getWallPosts(wallId: string): Promise<(WallPost & { post: Post })[]> {
    const result = await db
      .select({
        id: wallPosts.id,
        wallId: wallPosts.wallId,
        postId: wallPosts.postId,
        createdAt: wallPosts.createdAt,
        post: posts,
      })
      .from(wallPosts)
      .innerJoin(posts, eq(wallPosts.postId, posts.id))
      .where(eq(wallPosts.wallId, wallId))
      .orderBy(desc(wallPosts.createdAt));
    
    return result;
  }

  async getPostCount(wallId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(wallPosts)
      .where(eq(wallPosts.wallId, wallId));
    return result?.count || 0;
  }

  // Attribution methods
  async trackAttributionClick(click: InsertAttributionClick): Promise<AttributionClick> {
    const [attributionClick] = await db
      .insert(attributionClicks)
      .values(click)
      .returning();
    return attributionClick;
  }

  async getLatestClick(sessionToken: string, wallId: string): Promise<AttributionClick | undefined> {
    const [click] = await db
      .select()
      .from(attributionClicks)
      .where(and(
        eq(attributionClicks.sessionToken, sessionToken),
        eq(attributionClicks.wallId, wallId),
        gte(attributionClicks.expiresAt, new Date()) // Not expired
      ))
      .orderBy(desc(attributionClicks.clickedAt))
      .limit(1);
    return click || undefined;
  }

  async recordConversion(order: InsertAttributedOrder): Promise<AttributedOrder | null> {
    try {
      const [attributedOrder] = await db
        .insert(attributedOrders)
        .values(order)
        .returning();
      return attributedOrder;
    } catch (error: any) {
      // Unique constraint violation on orderId means already recorded
      if (error.code === '23505') {
        return null;
      }
      throw error;
    }
  }

  async getWallMetrics(wallId: string, startDate: Date, endDate: Date): Promise<{
    totalClicks: number;
    totalConversions: number;
    totalRevenueCents: number;
    conversionRate: number;
  }> {
    // Get total clicks in date range
    const [clicksResult] = await db
      .select({ count: count() })
      .from(attributionClicks)
      .where(and(
        eq(attributionClicks.wallId, wallId),
        gte(attributionClicks.clickedAt, startDate),
        sql`${attributionClicks.clickedAt} <= ${endDate}`
      ));
    const totalClicks = clicksResult?.count || 0;

    // Get conversions and revenue in date range
    const [conversionsResult] = await db
      .select({
        count: count(),
        revenue: sql<number>`COALESCE(SUM(${attributedOrders.subtotalCents}), 0)`
      })
      .from(attributedOrders)
      .where(and(
        eq(attributedOrders.wallId, wallId),
        gte(attributedOrders.purchasedAt, startDate),
        sql`${attributedOrders.purchasedAt} <= ${endDate}`
      ));

    const totalConversions = conversionsResult?.count || 0;
    const totalRevenueCents = Number(conversionsResult?.revenue) || 0;
    const conversionRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;

    return {
      totalClicks,
      totalConversions,
      totalRevenueCents,
      conversionRate,
    };
  }

  async cleanupExpiredClicks(): Promise<void> {
    await db
      .delete(attributionClicks)
      .where(sql`${attributionClicks.expiresAt} < NOW()`);
  }

  // Outbound click tracking methods
  async trackOutboundClick(click: InsertOutboundClick): Promise<OutboundClick> {
    const [outboundClick] = await db
      .insert(outboundClicks)
      .values(click)
      .returning();
    return outboundClick;
  }

  async getWallOutboundClickCount(wallId: string, startDate?: Date, endDate?: Date): Promise<number> {
    const conditions = [eq(outboundClicks.wallId, wallId)];
    
    if (startDate) {
      conditions.push(gte(outboundClicks.createdAt, startDate));
    }
    if (endDate) {
      conditions.push(sql`${outboundClicks.createdAt} <= ${endDate}`);
    }

    const [result] = await db
      .select({ count: count() })
      .from(outboundClicks)
      .where(and(...conditions));
    
    return result?.count || 0;
  }

  // Pending posts / moderation queue methods
  async createPendingPost(post: InsertPendingPost): Promise<PendingPost> {
    const [pendingPost] = await db
      .insert(pendingPosts)
      .values(post)
      .returning();
    return pendingPost;
  }

  async getUserPendingPosts(userId: string, status?: string): Promise<PendingPost[]> {
    const conditions = [eq(pendingPosts.userId, userId)];
    if (status) {
      conditions.push(eq(pendingPosts.status, status));
    }

    return await db
      .select()
      .from(pendingPosts)
      .where(and(...conditions))
      .orderBy(desc(pendingPosts.createdAt));
  }

  async getPendingPost(id: string): Promise<PendingPost | undefined> {
    const [pendingPost] = await db
      .select()
      .from(pendingPosts)
      .where(eq(pendingPosts.id, id));
    return pendingPost || undefined;
  }

  async updatePendingPostStatus(id: string, status: string): Promise<PendingPost> {
    const [updated] = await db
      .update(pendingPosts)
      .set({ status, reviewedAt: new Date() })
      .where(eq(pendingPosts.id, id))
      .returning();
    return updated;
  }

  async approvePendingPost(id: string): Promise<{ success: boolean; post?: Post }> {
    const pendingPost = await this.getPendingPost(id);
    if (!pendingPost) {
      return { success: false };
    }

    // Create approved post
    const post = await this.createPost({
      userId: pendingPost.userId,
      imageUrl: pendingPost.imageUrl || undefined,
      content: pendingPost.content || "",
      author: pendingPost.author || "Unknown",
      source: pendingPost.source,
      sourceUrl: pendingPost.sourceUrl || undefined,
      productTag: pendingPost.productTag || undefined,
      isApproved: true,
    });

    // Update pending post status
    await this.updatePendingPostStatus(id, "approved");

    return { success: true, post };
  }

  async rejectPendingPost(id: string): Promise<{ success: boolean }> {
    const pendingPost = await this.getPendingPost(id);
    if (!pendingPost) {
      return { success: false };
    }

    await this.updatePendingPostStatus(id, "rejected");
    return { success: true };
  }

  async bulkApprovePendingPosts(ids: string[]): Promise<number> {
    let approvedCount = 0;
    for (const id of ids) {
      const result = await this.approvePendingPost(id);
      if (result.success) approvedCount++;
    }
    return approvedCount;
  }

  async bulkRejectPendingPosts(ids: string[]): Promise<number> {
    let rejectedCount = 0;
    for (const id of ids) {
      const result = await this.rejectPendingPost(id);
      if (result.success) rejectedCount++;
    }
    return rejectedCount;
  }

  // Wall customization methods
  async getWallCustomization(wallId: string): Promise<WallCustomization | undefined> {
    const [customization] = await db
      .select()
      .from(wallCustomization)
      .where(eq(wallCustomization.wallId, wallId));
    return customization || undefined;
  }

  async createWallCustomization(customization: InsertWallCustomization): Promise<WallCustomization> {
    const [newCustomization] = await db
      .insert(wallCustomization)
      .values(customization)
      .returning();
    return newCustomization;
  }

  async updateWallCustomization(wallId: string, updates: Partial<InsertWallCustomization>): Promise<WallCustomization> {
    const existing = await this.getWallCustomization(wallId);
    
    if (!existing) {
      // Create new customization if it doesn't exist
      return this.createWallCustomization({ ...updates, wallId });
    }

    const [updated] = await db
      .update(wallCustomization)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(wallCustomization.wallId, wallId))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
