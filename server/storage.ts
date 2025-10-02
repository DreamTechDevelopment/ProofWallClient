import { 
  users, 
  sessions, 
  magicLinks, 
  auditLogs, 
  apiStats,
  type User, 
  type InsertUser, 
  type Session, 
  type InsertSession,
  type MagicLink,
  type InsertMagicLink,
  type AuditLog,
  type InsertAuditLog 
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, count, sum, avg } from "drizzle-orm";

// Updated interface to match new schema requirements
export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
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

  // Audit log methods
  createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(page: number, limit: number): Promise<AuditLog[]>;
  getRecentActivity(userId: string, limit: number): Promise<AuditLog[]>;

  // Dashboard stats
  getDashboardStats(userId: string): Promise<{
    apiCalls: number;
    activeSessions: number;
    successRate: string;
    dataUsage: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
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
    
    return userSessions.map(session => ({
      ...session,
      isCurrent: false // This would need to be determined by comparing with current session
    })) as Session[];
  }

  async deleteSession(sessionId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  }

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

  async createAuditLog(insertAuditLog: InsertAuditLog): Promise<AuditLog> {
    const [auditLog] = await db
      .insert(auditLogs)
      .values(insertAuditLog)
      .returning();
    return auditLog;
  }

  async getAuditLogs(page: number, limit: number): Promise<AuditLog[]> {
    const offset = (page - 1) * limit;
    
    const logs = await db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        method: auditLogs.method,
        endpoint: auditLogs.endpoint,
        statusCode: auditLogs.statusCode,
        requestBody: auditLogs.requestBody,
        responseBody: auditLogs.responseBody,
        duration: auditLogs.duration,
        ipAddress: auditLogs.ipAddress,
        userAgent: auditLogs.userAgent,
        createdAt: auditLogs.createdAt,
        user: {
          email: users.email
        }
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    return logs as AuditLog[];
  }

  async getRecentActivity(userId: string, limit: number): Promise<AuditLog[]> {
    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.userId, userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);

    return logs;
  }

  async getDashboardStats(userId: string): Promise<{
    apiCalls: number;
    activeSessions: number;
    successRate: string;
    dataUsage: string;
  }> {
    // Get total API calls for user in last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const [apiCallsResult] = await db
      .select({ count: count() })
      .from(auditLogs)
      .where(and(
        eq(auditLogs.userId, userId),
        gte(auditLogs.createdAt, thirtyDaysAgo)
      ));

    // Get active sessions count
    const [activeSessionsResult] = await db
      .select({ count: count() })
      .from(sessions)
      .where(and(
        eq(sessions.userId, userId),
        gte(sessions.expiresAt, new Date())
      ));

    // Calculate success rate (2xx status codes)
    const [successfulCallsResult] = await db
      .select({ count: count() })
      .from(auditLogs)
      .where(and(
        eq(auditLogs.userId, userId),
        gte(auditLogs.createdAt, thirtyDaysAgo),
        gte(auditLogs.statusCode, 200),
        gte(auditLogs.statusCode, 300)
      ));

    const totalCalls = apiCallsResult.count || 0;
    const successfulCalls = successfulCallsResult.count || 0;
    const successRate = totalCalls > 0 ? ((successfulCalls / totalCalls) * 100).toFixed(1) : "0.0";

    return {
      apiCalls: totalCalls,
      activeSessions: activeSessionsResult.count || 0,
      successRate: `${successRate}%`,
      dataUsage: "0 GB", // This would need to be calculated based on actual usage tracking
    };
  }
}

export const storage = new DatabaseStorage();
