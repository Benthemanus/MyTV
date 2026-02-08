import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Media files table - stores metadata for uploaded video/audio files
 */
export const media = mysqlTable("media", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  fileType: mysqlEnum("fileType", ["video", "audio"]).notNull(),
  mimeType: varchar("mimeType", { length: 100 }).notNull(),
  durationMs: bigint("durationMs", { mode: "number" }).notNull(), // Duration in milliseconds
  fileKey: varchar("fileKey", { length: 512 }).notNull(), // S3 file key
  fileUrl: text("fileUrl").notNull(), // S3 public URL
  fileSizeBytes: bigint("fileSizeBytes", { mode: "number" }).notNull(),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Media = typeof media.$inferSelect;
export type InsertMedia = typeof media.$inferInsert;

/**
 * Channels table - represents a virtual TV channel (can be a single media file or a series)
 */
export const channels = mysqlTable("channels", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  channelType: mysqlEnum("channelType", ["individual", "series", "playlist"]).notNull(),
  virtualStartTime: timestamp("virtualStartTime").notNull(), // When the channel "started" (for timeline calculation)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Channel = typeof channels.$inferSelect;
export type InsertChannel = typeof channels.$inferInsert;

/**
 * Channel media mapping - links media files to channels
 * For individual channels: one media per channel
 * For series/playlists: multiple media files in sequence
 */
export const channelMedia = mysqlTable("channelMedia", {
  id: int("id").autoincrement().primaryKey(),
  channelId: int("channelId").notNull(),
  mediaId: int("mediaId").notNull(),
  sequenceOrder: int("sequenceOrder").notNull(), // Order in which media plays (0-indexed)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChannelMedia = typeof channelMedia.$inferSelect;
export type InsertChannelMedia = typeof channelMedia.$inferInsert;

/**
 * Viewing history table - tracks when users watch content
 */
export const viewingHistory = mysqlTable("viewingHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  channelId: int("channelId").notNull(),
  mediaId: int("mediaId").notNull(),
  watchedAtTimestamp: timestamp("watchedAtTimestamp").notNull(), // When the user started watching
  watchedDurationMs: bigint("watchedDurationMs", { mode: "number" }).notNull(), // How long they watched
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ViewingHistory = typeof viewingHistory.$inferSelect;
export type InsertViewingHistory = typeof viewingHistory.$inferInsert;

/**
 * Playlists table - custom user-created playlists
 */
export const playlists = mysqlTable("playlists", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Playlist = typeof playlists.$inferSelect;
export type InsertPlaylist = typeof playlists.$inferInsert;

/**
 * Playlist channels mapping - links channels to custom playlists
 */
export const playlistChannels = mysqlTable("playlistChannels", {
  id: int("id").autoincrement().primaryKey(),
  playlistId: int("playlistId").notNull(),
  channelId: int("channelId").notNull(),
  sequenceOrder: int("sequenceOrder").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlaylistChannel = typeof playlistChannels.$inferSelect;
export type InsertPlaylistChannel = typeof playlistChannels.$inferInsert;

/**
 * Analytics table - aggregated viewing statistics
 */
export const analytics = mysqlTable("analytics", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  totalMediaFiles: int("totalMediaFiles").notNull().default(0),
  totalChannels: int("totalChannels").notNull().default(0),
  totalWatchTimeMs: bigint("totalWatchTimeMs", { mode: "number" }).notNull().default(0),
  mostWatchedChannelId: int("mostWatchedChannelId"),
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow().notNull(),
});

export type Analytics = typeof analytics.$inferSelect;
export type InsertAnalytics = typeof analytics.$inferInsert;
