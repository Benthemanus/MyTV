import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { authenticateDevice } from "./device-auth";
import { generatePresignedUploadUrl } from "./presigned-upload";
import {
  createMedia,
  getUserMedia,
  getMediaById,
  deleteMedia,
  createChannel,
  getUserChannels,
  getChannelMediaList,
  calculateChannelPosition,
  addMediaToChannel,
  updateUserAnalytics,
  getUserAnalytics,
  recordViewingHistory,
  getUserViewingHistory,
  createPlaylist,
  getUserPlaylists,
  addChannelToPlaylist,
} from "./db";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  device: router({
    authenticate: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .mutation(async ({ input }) => {
        const user = await authenticateDevice(input.deviceId);
        return { user, success: true };
      }),
  }),

  // ============= MEDIA ROUTES =============
  media: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserMedia(ctx.user.id);
    }),

    getPresignedUrl: protectedProcedure
      .input(
        z.object({
          fileName: z.string(),
          mimeType: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          const fileKey = `media/${ctx.user.id}/${Date.now()}-${input.fileName}`;
          const { url, key } = await generatePresignedUploadUrl(fileKey, input.mimeType);
          return { url, key, success: true };
        } catch (error) {
          console.error("Presigned URL generation error:", error);
          throw new Error("Failed to generate upload URL");
        }
      }),

    createFromUrl: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1).max(255),
          description: z.string().optional(),
          fileType: z.enum(["video", "audio"]),
          mimeType: z.string(),
          durationMs: z.number().positive(),
          fileKey: z.string(),
          fileUrl: z.string(),
          fileSizeBytes: z.number().positive(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          await createMedia(ctx.user.id, {
            title: input.title,
            description: input.description,
            fileType: input.fileType,
            mimeType: input.mimeType,
            durationMs: input.durationMs,
            fileKey: input.fileKey,
            fileUrl: input.fileUrl,
            fileSizeBytes: input.fileSizeBytes,
          });

          await updateUserAnalytics(ctx.user.id);

          return { success: true };
        } catch (error) {
          console.error("Media creation error:", error);
          throw new Error("Failed to create media record");
        }
      }),

    delete: protectedProcedure
      .input(z.object({ mediaId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const mediaItem = await getMediaById(input.mediaId, ctx.user.id);
        if (!mediaItem) {
          throw new Error("Media not found");
        }

        await deleteMedia(input.mediaId, ctx.user.id);
        await updateUserAnalytics(ctx.user.id);

        return { success: true };
      }),
  }),

  // ============= CHANNEL ROUTES =============
  channels: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const userChannels = await getUserChannels(ctx.user.id);
      
      // Enrich channels with current playback position
      const enrichedChannels = await Promise.all(
        userChannels.map(async (channel) => {
          const mediaList = await getChannelMediaList(channel.id);
          const position = calculateChannelPosition(channel, mediaList);
          return {
            ...channel,
            currentPosition: position,
            mediaCount: mediaList.length,
          };
        })
      );

      return enrichedChannels;
    }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          description: z.string().optional(),
          channelType: z.enum(["individual", "series", "playlist"]),
          mediaIds: z.array(z.number()),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          // Create channel with virtual start time set to now
          await createChannel(ctx.user.id, {
            name: input.name,
            description: input.description,
            channelType: input.channelType,
            virtualStartTime: new Date(),
          });

          // Get the created channel
          const channels = await getUserChannels(ctx.user.id);
          const newChannel = channels[0];
          const channelId = newChannel.id;

          // Add media to channel in sequence
          for (let i = 0; i < input.mediaIds.length; i++) {
            const mediaId = input.mediaIds[i];
            const mediaItem = await getMediaById(mediaId, ctx.user.id);
            if (!mediaItem) {
              throw new Error(`Media ${mediaId} not found`);
            }
            await addMediaToChannel(channelId, mediaId, i);
          }

          await updateUserAnalytics(ctx.user.id);

          return { success: true, channelId };
        } catch (error) {
          console.error("Channel creation error:", error);
          throw new Error("Failed to create channel");
        }
      }),

    update: protectedProcedure
      .input(
        z.object({
          channelId: z.number(),
          name: z.string().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // TODO: Implement channel update logic
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ channelId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        // TODO: Implement channel deletion with cascade
        return { success: true };
      }),

    getPlaybackInfo: protectedProcedure
      .input(z.object({ channelId: z.number() }))
      .query(async ({ ctx, input }) => {
        const channel = await getUserChannels(ctx.user.id);
        const targetChannel = channel.find(c => c.id === input.channelId);
        
        if (!targetChannel) {
          throw new Error("Channel not found");
        }

        const mediaList = await getChannelMediaList(input.channelId);
        const position = calculateChannelPosition(targetChannel, mediaList);

        return {
          channel: targetChannel,
          mediaList,
          currentPosition: position,
        };
      }),
  }),

  // ============= VIEWING HISTORY & ANALYTICS =============
  viewing: router({
    recordWatch: protectedProcedure
      .input(
        z.object({
          channelId: z.number(),
          mediaId: z.number(),
          watchTimeMs: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          await recordViewingHistory(ctx.user.id, input.channelId, input.mediaId, input.watchTimeMs);

          await updateUserAnalytics(ctx.user.id);

          return { success: true };
        } catch (error) {
          console.error("Viewing history error:", error);
          throw new Error("Failed to record viewing history");
        }
      }),

    getHistory: protectedProcedure.query(async ({ ctx }) => {
      return await getUserViewingHistory(ctx.user.id);
    }),

    getAnalytics: protectedProcedure.query(async ({ ctx }) => {
      return await getUserAnalytics(ctx.user.id);
    }),
  }),

  // ============= PLAYLIST ROUTES =============
  playlists: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserPlaylists(ctx.user.id);
    }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          await createPlaylist(ctx.user.id, {
            name: input.name,
            description: input.description,
          });

          return { success: true };
        } catch (error) {
          console.error("Playlist creation error:", error);
          throw new Error("Failed to create playlist");
        }
      }),

    addChannel: protectedProcedure
      .input(
        z.object({
          playlistId: z.number(),
          channelId: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          await addChannelToPlaylist(input.playlistId, input.channelId, 0);
          return { success: true };
        } catch (error) {
          console.error("Add channel to playlist error:", error);
          throw new Error("Failed to add channel to playlist");
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
