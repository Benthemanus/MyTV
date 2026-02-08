import { eq, and, desc, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, media, channels, channelMedia, viewingHistory, playlists, playlistChannels, analytics } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============= MEDIA FUNCTIONS =============

export async function createMedia(userId: number, mediaData: {
  title: string;
  description?: string;
  fileType: "video" | "audio";
  mimeType: string;
  durationMs: number;
  fileKey: string;
  fileUrl: string;
  fileSizeBytes: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(media).values({
    userId,
    ...mediaData,
  });

  return result;
}

export async function getUserMedia(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(media).where(eq(media.userId, userId)).orderBy(desc(media.createdAt));
}

export async function getMediaById(mediaId: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(media).where(and(eq(media.id, mediaId), eq(media.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function deleteMedia(mediaId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(media).where(and(eq(media.id, mediaId), eq(media.userId, userId)));
}

// ============= CHANNEL FUNCTIONS =============

export async function createChannel(userId: number, channelData: {
  name: string;
  description?: string;
  channelType: "individual" | "series" | "playlist";
  virtualStartTime: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(channels).values({
    userId,
    ...channelData,
  });

  return result;
}

export async function getUserChannels(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(channels).where(eq(channels.userId, userId)).orderBy(desc(channels.createdAt));
}

export async function getChannelById(channelId: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(channels).where(and(eq(channels.id, channelId), eq(channels.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateChannel(channelId: number, userId: number, updates: { name?: string; description?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(channels).set(updates).where(and(eq(channels.id, channelId), eq(channels.userId, userId)));
}

export async function deleteChannel(channelId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Delete associated media mappings
  await db.delete(channelMedia).where(eq(channelMedia.channelId, channelId));
  // Delete the channel
  await db.delete(channels).where(and(eq(channels.id, channelId), eq(channels.userId, userId)));
}

// ============= CHANNEL MEDIA FUNCTIONS =============

export async function addMediaToChannel(channelId: number, mediaId: number, sequenceOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(channelMedia).values({
    channelId,
    mediaId,
    sequenceOrder,
  });
}

export async function getChannelMediaList(channelId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: channelMedia.id,
      mediaId: channelMedia.mediaId,
      sequenceOrder: channelMedia.sequenceOrder,
      media: media,
    })
    .from(channelMedia)
    .innerJoin(media, eq(channelMedia.mediaId, media.id))
    .where(eq(channelMedia.channelId, channelId))
    .orderBy(asc(channelMedia.sequenceOrder));

  return result;
}

export async function removeMediaFromChannel(channelMediaId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(channelMedia).where(eq(channelMedia.id, channelMediaId));
}

// ============= VIRTUAL TIMELINE ENGINE =============

/**
 * Calculate the current playback position for a channel based on virtual timeline
 * @param channel The channel with virtualStartTime
 * @param channelMediaList Array of media files in the channel (in sequence order)
 * @returns Object with current media index, position in current media (ms), and total channel duration
 */
export function calculateChannelPosition(
  channel: { virtualStartTime: Date },
  channelMediaList: Array<{ media: { durationMs: number } }>
) {
  const now = new Date();
  const elapsedMs = now.getTime() - channel.virtualStartTime.getTime();

  // Calculate total duration of all media in channel
  const totalDurationMs = channelMediaList.reduce((sum, item) => sum + item.media.durationMs, 0);

  if (totalDurationMs === 0) {
    return { currentMediaIndex: 0, positionInMediaMs: 0, totalDurationMs: 0 };
  }

  // Use modulo to handle looping
  const loopedElapsedMs = elapsedMs % totalDurationMs;

  // Find which media file is currently playing
  let accumulatedMs = 0;
  let currentMediaIndex = 0;

  for (let i = 0; i < channelMediaList.length; i++) {
    const mediaDurationMs = channelMediaList[i].media.durationMs;
    if (accumulatedMs + mediaDurationMs > loopedElapsedMs) {
      currentMediaIndex = i;
      break;
    }
    accumulatedMs += mediaDurationMs;
  }

  const positionInMediaMs = loopedElapsedMs - accumulatedMs;

  return {
    currentMediaIndex,
    positionInMediaMs,
    totalDurationMs,
  };
}

// ============= VIEWING HISTORY FUNCTIONS =============

export async function recordViewingHistory(userId: number, channelId: number, mediaId: number, watchedDurationMs: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(viewingHistory).values({
    userId,
    channelId,
    mediaId,
    watchedAtTimestamp: new Date(),
    watchedDurationMs,
  });
}

export async function getUserViewingHistory(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(viewingHistory)
    .where(eq(viewingHistory.userId, userId))
    .orderBy(desc(viewingHistory.createdAt))
    .limit(limit);
}

// ============= PLAYLIST FUNCTIONS =============

export async function createPlaylist(userId: number, playlistData: { name: string; description?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(playlists).values({
    userId,
    ...playlistData,
  });

  return result;
}

export async function getUserPlaylists(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(playlists).where(eq(playlists.userId, userId)).orderBy(desc(playlists.createdAt));
}

export async function addChannelToPlaylist(playlistId: number, channelId: number, sequenceOrder: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(playlistChannels).values({
    playlistId,
    channelId,
    sequenceOrder,
  });
}

export async function getPlaylistChannels(playlistId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: playlistChannels.id,
      channelId: playlistChannels.channelId,
      sequenceOrder: playlistChannels.sequenceOrder,
      channel: channels,
    })
    .from(playlistChannels)
    .innerJoin(channels, eq(playlistChannels.channelId, channels.id))
    .where(eq(playlistChannels.playlistId, playlistId))
    .orderBy(asc(playlistChannels.sequenceOrder));

  return result;
}

// ============= ANALYTICS FUNCTIONS =============

export async function updateUserAnalytics(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const userMedia = await db.select().from(media).where(eq(media.userId, userId));
  const userChannels = await db.select().from(channels).where(eq(channels.userId, userId));
  const userHistory = await db.select().from(viewingHistory).where(eq(viewingHistory.userId, userId));

  const totalWatchTimeMs = userHistory.reduce((sum, item) => sum + item.watchedDurationMs, 0);

  // Find most watched channel
  const channelWatchMap: Record<number, number> = {};
  userHistory.forEach((item) => {
    channelWatchMap[item.channelId] = (channelWatchMap[item.channelId] || 0) + item.watchedDurationMs;
  });

  let mostWatchedChannelId = null;
  let maxWatchTime = 0;
  for (const [channelId, watchTime] of Object.entries(channelWatchMap)) {
    if (watchTime > maxWatchTime) {
      maxWatchTime = watchTime;
      mostWatchedChannelId = parseInt(channelId);
    }
  }

  // Upsert analytics
  const existingAnalytics = await db.select().from(analytics).where(eq(analytics.userId, userId)).limit(1);

  if (existingAnalytics.length > 0) {
    await db.update(analytics).set({
      totalMediaFiles: userMedia.length,
      totalChannels: userChannels.length,
      totalWatchTimeMs,
      mostWatchedChannelId,
    }).where(eq(analytics.userId, userId));
  } else {
    await db.insert(analytics).values({
      userId,
      totalMediaFiles: userMedia.length,
      totalChannels: userChannels.length,
      totalWatchTimeMs,
      mostWatchedChannelId,
    });
  }
}

export async function getUserAnalytics(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(analytics).where(eq(analytics.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}
