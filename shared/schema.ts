import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer, boolean, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table with subscription fields
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password"),
  name: text("name"),
  plan: text("plan").default("free").notNull(), // free, creator, pro
  stripeCustomerId: text("stripe_customer_id"),
  currentPeriodEnd: timestamp("current_period_end"),
  company: text("company"),
  walletAddress: text("wallet_address"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  deviceInfo: text("device_info"),
  ipAddress: text("ip_address"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const magicLinks = pgTable("magic_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  used: boolean("used").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Walls table
export const walls = pgTable("walls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  theme: text("theme").default("light").notNull(), // light, dark, custom
  layout: text("layout").default("grid").notNull(), // grid, masonry, list
  isPublished: boolean("is_published").default(true).notNull(),
  heatCount: integer("heat_count").default(0).notNull(), // Fire count
  viewCount: integer("view_count").default(0).notNull(), // View count
  showStatsOnEmbed: boolean("show_stats_on_embed").default(false).notNull(), // Pro: show stats publicly
  ctaUrl: text("cta_url"), // Optional CTA link for attribution tracking
  ctaText: text("cta_text").default("Shop Now"), // CTA button text
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => {
  return {
    userIdIdx: index("idx_walls_user_id").on(table.userId),
    slugIdx: index("idx_walls_slug").on(table.slug),
  };
});

// Posts table
export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  imageUrl: text("image_url"),
  content: text("content").notNull(),
  author: text("author").notNull(),
  source: text("source").notNull(), // twitter, instagram, review, wallet, etc
  sourceUrl: text("source_url"),
  productTag: text("product_tag"),
  isApproved: boolean("is_approved").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => {
  return {
    userIdIdx: index("idx_posts_user_id").on(table.userId),
  };
});

// Wall-Post relationship table
export const wallPosts = pgTable("wall_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull(),
  postId: varchar("post_id").references(() => posts.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: index("idx_wall_posts_wall_id").on(table.wallId),
    postIdIdx: index("idx_wall_posts_post_id").on(table.postId),
    uniqueWallPost: uniqueIndex("unique_wall_post").on(table.wallId, table.postId),
  };
});

// Engagement events for server-side dedupe
export const engagementEvents = pgTable("engagement_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull(),
  eventType: text("event_type").notNull(), // "fire" or "view"
  ipAddress: text("ip_address").notNull(),
  eventDate: text("event_date").notNull(), // YYYY-MM-DD for fire dedupe
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: index("idx_engagement_wall_id").on(table.wallId),
    dedupeIdx: uniqueIndex("idx_engagement_dedupe").on(table.wallId, table.eventType, table.ipAddress, table.eventDate),
  };
});

// Attribution clicks - track CTA clicks with session tokens
export const attributionClicks = pgTable("attribution_clicks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull(),
  sessionToken: text("session_token").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  clickedAt: timestamp("clicked_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(), // 24h from click
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: index("idx_attribution_clicks_wall_id").on(table.wallId),
    sessionTokenIdx: index("idx_attribution_clicks_session_token").on(table.sessionToken),
    expiresAtIdx: index("idx_attribution_clicks_expires_at").on(table.expiresAt),
  };
});

// Attributed orders - track conversions
export const attributedOrders = pgTable("attributed_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: text("order_id").notNull().unique(), // External order ID from merchant
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull(),
  sessionToken: text("session_token").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(), // Store in cents to avoid float issues
  currency: text("currency").notNull().default("USD"),
  purchasedAt: timestamp("purchased_at").notNull(),
  rawPayload: jsonb("raw_payload"), // Store original data for debugging
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: index("idx_attributed_orders_wall_id").on(table.wallId),
    sessionTokenIdx: index("idx_attributed_orders_session_token").on(table.sessionToken),
    purchasedAtIdx: index("idx_attributed_orders_purchased_at").on(table.purchasedAt),
    orderIdIdx: uniqueIndex("idx_attributed_orders_order_id").on(table.orderId),
  };
});

// Pending posts for moderation queue
export const pendingPosts = pgTable("pending_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  source: text("source").notNull(), // tiktok, instagram, x, youtube, url, csv
  sourceUrl: text("source_url"),
  imageUrl: text("image_url"),
  content: text("content"),
  author: text("author"),
  productTag: text("product_tag"),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  autoPullRuleId: varchar("auto_pull_rule_id"), // null if manually added
  rawData: jsonb("raw_data"), // Store original API response
  createdAt: timestamp("created_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
}, (table) => {
  return {
    userIdIdx: index("idx_pending_posts_user_id").on(table.userId),
    statusIdx: index("idx_pending_posts_status").on(table.status),
    autoPullRuleIdIdx: index("idx_pending_posts_auto_pull_rule_id").on(table.autoPullRuleId),
  };
});

// Outbound click tracking - track clicks from post cards to original sources
export const outboundClicks = pgTable("outbound_clicks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull(),
  postId: varchar("post_id").references(() => posts.id, { onDelete: "cascade" }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: index("idx_outbound_clicks_wall_id").on(table.wallId),
    postIdIdx: index("idx_outbound_clicks_post_id").on(table.postId),
    createdAtIdx: index("idx_outbound_clicks_created_at").on(table.createdAt),
  };
});

// Wall customization settings (Creator+ plans)
export const wallCustomization = pgTable("wall_customization", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallId: varchar("wall_id").references(() => walls.id, { onDelete: "cascade" }).notNull().unique(),
  primaryColor: text("primary_color").default("#3b82f6"), // Hex color
  secondaryColor: text("secondary_color").default("#8b5cf6"),
  backgroundColor: text("background_color").default("#ffffff"),
  textColor: text("text_color").default("#000000"),
  fontFamily: text("font_family").default("Inter"),
  imageShape: text("image_shape").default("rounded"), // rounded, square, circle
  cardStyle: text("card_style").default("elevated"), // elevated, flat, bordered
  removeBranding: boolean("remove_branding").default(false), // Pro only
  customCss: text("custom_css"), // Pro only - custom CSS overrides
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => {
  return {
    wallIdIdx: uniqueIndex("idx_wall_customization_wall_id").on(table.wallId),
  };
});

// Auto-pull rules for scheduled content fetching (Pro plan)
export const autoPullRules = pgTable("auto_pull_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(), // User-friendly name
  source: text("source").notNull(), // tiktok, instagram, x, youtube
  sourceType: text("source_type").notNull(), // handle, hashtag, url
  sourceValue: text("source_value").notNull(), // @username, #hashtag, or URL
  frequency: text("frequency").notNull().default("daily"), // hourly, daily, weekly
  isActive: boolean("is_active").default(true).notNull(),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => {
  return {
    userIdIdx: index("idx_auto_pull_rules_user_id").on(table.userId),
    isActiveIdx: index("idx_auto_pull_rules_is_active").on(table.isActive),
    nextRunAtIdx: index("idx_auto_pull_rules_next_run_at").on(table.nextRunAt),
  };
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  walls: many(walls),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const wallsRelations = relations(walls, ({ one, many }) => ({
  user: one(users, {
    fields: [walls.userId],
    references: [users.id],
  }),
  wallPosts: many(wallPosts),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  wallPosts: many(wallPosts),
}));

export const wallPostsRelations = relations(wallPosts, ({ one }) => ({
  wall: one(walls, {
    fields: [wallPosts.wallId],
    references: [walls.id],
  }),
  post: one(posts, {
    fields: [wallPosts.postId],
    references: [posts.id],
  }),
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});

export const magicLinkSchema = z.object({
  email: z.string().email(),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export const insertMagicLinkSchema = createInsertSchema(magicLinks).omit({
  id: true,
  createdAt: true,
});

export const insertWallSchema = createInsertSchema(walls).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWallPostSchema = createInsertSchema(wallPosts).omit({
  id: true,
  createdAt: true,
});

export const insertEngagementEventSchema = createInsertSchema(engagementEvents).omit({
  id: true,
  createdAt: true,
});

export const insertAttributionClickSchema = createInsertSchema(attributionClicks).omit({
  id: true,
  createdAt: true,
});

export const insertAttributedOrderSchema = createInsertSchema(attributedOrders).omit({
  id: true,
  createdAt: true,
});

export const insertPendingPostSchema = createInsertSchema(pendingPosts).omit({
  id: true,
  createdAt: true,
  reviewedAt: true,
});

export const insertOutboundClickSchema = createInsertSchema(outboundClicks).omit({
  id: true,
  createdAt: true,
});

export const insertWallCustomizationSchema = createInsertSchema(wallCustomization).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAutoPullRuleSchema = createInsertSchema(autoPullRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Outbound click tracking schema
export const outboundClickRequestSchema = z.object({
  postId: z.string().min(1).optional(),
});

// Attribution API schemas
export const attributionClickRequestSchema = z.object({
  wallSlug: z.string().min(1),
  ctaUrl: z.string().url().optional(),
});

export const attributionConversionRequestSchema = z.object({
  sessionToken: z.string().min(1),
  wallSlug: z.string().min(1),
  orderId: z.string().min(1),
  subtotal: z.number().min(0),
  currency: z.string().length(3).default("USD"),
  purchasedAt: z.string().datetime().optional(),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type MagicLink = typeof magicLinks.$inferSelect;
export type InsertMagicLink = z.infer<typeof insertMagicLinkSchema>;
export type Wall = typeof walls.$inferSelect;
export type InsertWall = z.infer<typeof insertWallSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type WallPost = typeof wallPosts.$inferSelect;
export type InsertWallPost = z.infer<typeof insertWallPostSchema>;
export type EngagementEvent = typeof engagementEvents.$inferSelect;
export type InsertEngagementEvent = z.infer<typeof insertEngagementEventSchema>;
export type AttributionClick = typeof attributionClicks.$inferSelect;
export type InsertAttributionClick = z.infer<typeof insertAttributionClickSchema>;
export type AttributedOrder = typeof attributedOrders.$inferSelect;
export type InsertAttributedOrder = z.infer<typeof insertAttributedOrderSchema>;
export type AttributionClickRequest = z.infer<typeof attributionClickRequestSchema>;
export type AttributionConversionRequest = z.infer<typeof attributionConversionRequestSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type SignupRequest = z.infer<typeof signupSchema>;
export type MagicLinkRequest = z.infer<typeof magicLinkSchema>;
export type PendingPost = typeof pendingPosts.$inferSelect;
export type InsertPendingPost = z.infer<typeof insertPendingPostSchema>;
export type OutboundClick = typeof outboundClicks.$inferSelect;
export type InsertOutboundClick = z.infer<typeof insertOutboundClickSchema>;
export type WallCustomization = typeof wallCustomization.$inferSelect;
export type InsertWallCustomization = z.infer<typeof insertWallCustomizationSchema>;
export type AutoPullRule = typeof autoPullRules.$inferSelect;
export type InsertAutoPullRule = z.infer<typeof insertAutoPullRuleSchema>;
export type OutboundClickRequest = z.infer<typeof outboundClickRequestSchema>;
