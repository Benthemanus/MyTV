import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { authenticateDevice } from "./device-auth";
import {
  createMedia,
  getUserMedia,
  getMediaById,
  deleteMedia,
  createChannel,
  getUserChannels,
  getChannelById,
  updateChannel,
  deleteChannel,
  addMediaToChannel,
  getChannelMediaList,
  removeMediaFromChannel,
  calculateChannelPosition,
  recordViewingHistory,
  getUserViewingHistory,
  createPlaylist,
  getUserPlaylists,
  addChannelToPlaylist,
  getPlaylistChannels,
  updateUserAnalytics,
  getUserAnalytics,
} from "./db";
import { storagePut } from "./storage";
import { notifyOwner } from "./_core/notification";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    
    authenticateDevice: publicProcedure
      .input(z.object({ deviceId: z.string() }))
      .mutation(async ({ input }) => {
        try {
          const user = await authenticateDevice(input.deviceId);
          return {
            success: true,
            user,
          };
        } catch (error) {
          console.error("Device authentication error:", error);
          throw new Error("Failed to authenticate device");
        }
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============= MEDIA ROUTES =============
  media: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserMedia(ctx.user.id);
    }),

    upload: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1).max(255),
          description: z.string().optional(),
          fileType: z.enum(["video", "audio"]),
          mimeType: z.string(),
          durationMs: z.number().positive(),
          fileData: z.string(), // Base64 encoded data from browser
          fileName: z.string(),
          fileSizeBytes: z.number().positive(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          // Convert base64 to buffer for S3 upload
          const buffer = Buffer.from(input.fileData, 'base64');
          
          // Upload file to S3
          const fileKey = `media/${ctx.user.id}/${Date.now()}-${input.fileName}`;
          const { url } = await storagePut(fileKey, buffer, input.mimeType);

          // Create media record
          await createMedia(ctx.user.id, {
            title: input.title,
            description: input.description,
            fileType: input.fileType,
            mimeType: input.mimeType,
            durationMs: input.durationMs,
            fileKey,
            fileUrl: url,
            fileSizeBytes: input.fileSizeBytes,
          });

          // Update analytics
          await updateUserAnalytics(ctx.user.id);

          return { success: true };
        } catch (error) {
          console.error("Media upload error:", error);
          throw new Error("Failed to upload media");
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

    getDetail: protectedProcedure
      .input(z.object({ channelId: z.number() }))
      .query(async ({ ctx, input }) => {
        const channel = await getChannelById(input.channelId, ctx.user.id);
        if (!channel) {
          throw new Error("Channel not found");
        }

        const mediaList = await getChannelMediaList(input.channelId);
        const position = calculateChannelPosition(channel, mediaList);

        return {
          ...channel,
          mediaList,
          currentPosition: position,
        };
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
        const channel = await getChannelById(input.channelId, ctx.user.id);
        if (!channel) {
          throw new Error("Channel not found");
        }

        await updateChannel(input.channelId, ctx.user.id, {
          name: input.name,
          description: input.description,
        });

        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ channelId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const channel = await getChannelById(input.channelId, ctx.user.id);
        if (!channel) {
          throw new Error("Channel not found");
        }

        await deleteChannel(input.channelId, ctx.user.id);
        await updateUserAnalytics(ctx.user.id);

        return { success: true };
      }),

    addMedia: protectedProcedure
      .input(
        z.object({
          channelId: z.number(),
          mediaId: z.number(),
          sequenceOrder: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const channel = await getChannelById(input.channelId, ctx.user.id);
        if (!channel) {
          throw new Error("Channel not found");
        }

        const mediaItem = await getMediaById(input.mediaId, ctx.user.id);
        if (!mediaItem) {
          throw new Error("Media not found");
        }

        await addMediaToChannel(input.channelId, input.mediaId, input.sequenceOrder);
        return { success: true };
      }),

    removeMedia: protectedProcedure
      .input(z.object({ channelMediaId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await removeMediaFromChannel(input.channelMediaId);
        return { success: true };
      }),
  }),

  // ============= PLAYBACK ROUTES =============
  playback: router({
    recordWatch: protectedProcedure
      .input(
        z.object({
          channelId: z.number(),
          mediaId: z.number(),
          watchedDurationMs: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await recordViewingHistory(ctx.user.id, input.channelId, input.mediaId, input.watchedDurationMs);
        await updateUserAnalytics(ctx.user.id);
        return { success: true };
      }),

    getHistory: protectedProcedure.query(async ({ ctx }) => {
      return await getUserViewingHistory(ctx.user.id);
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
        await createPlaylist(ctx.user.id, input);
        const playlists = await getUserPlaylists(ctx.user.id);
        const newPlaylist = playlists[0];
        return { success: true, playlistId: newPlaylist.id };
      }),

    addChannel: protectedProcedure
      .input(
        z.object({
          playlistId: z.number(),
          channelId: z.number(),
          sequenceOrder: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await addChannelToPlaylist(input.playlistId, input.channelId, input.sequenceOrder);
        return { success: true };
      }),

    getChannels: protectedProcedure
      .input(z.object({ playlistId: z.number() }))
      .query(async ({ ctx, input }) => {
        return await getPlaylistChannels(input.playlistId);
      }),
  }),

  // ============= ANALYTICS ROUTES =============
  analytics: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      return await getUserAnalytics(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
