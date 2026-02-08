import { describe, expect, it, beforeEach } from "vitest";
import { calculateChannelPosition } from "./db";

describe("Virtual Timeline Engine", () => {
  describe("calculateChannelPosition", () => {
    it("should return correct position for single media file", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 30 * 60 * 1000), // Started 30 minutes ago
      };

      const mediaList = [
        {
          media: { durationMs: 60 * 60 * 1000 }, // 1 hour
        },
      ];

      const position = calculateChannelPosition(channel, mediaList);

      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBeGreaterThan(29 * 60 * 1000); // Should be around 30 minutes
      expect(position.positionInMediaMs).toBeLessThan(31 * 60 * 1000);
      expect(position.totalDurationMs).toBe(60 * 60 * 1000);
    });

    it("should loop back to start after reaching end", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 90 * 60 * 1000), // Started 90 minutes ago
      };

      const mediaList = [
        {
          media: { durationMs: 60 * 60 * 1000 }, // 1 hour
        },
      ];

      const position = calculateChannelPosition(channel, mediaList);

      // After 90 minutes with 60-minute content, should be 30 minutes into the second loop
      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBeGreaterThan(29 * 60 * 1000);
      expect(position.positionInMediaMs).toBeLessThan(31 * 60 * 1000);
    });

    it("should handle multiple media files in sequence", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 90 * 60 * 1000), // Started 90 minutes ago
      };

      const mediaList = [
        { media: { durationMs: 30 * 60 * 1000 } }, // 30 minutes
        { media: { durationMs: 30 * 60 * 1000 } }, // 30 minutes
        { media: { durationMs: 30 * 60 * 1000 } }, // 30 minutes
      ];

      const position = calculateChannelPosition(channel, mediaList);

      // Total duration is 90 minutes, elapsed is 90 minutes, so should be back at start
      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBe(0);
      expect(position.totalDurationMs).toBe(90 * 60 * 1000);
    });

    it("should correctly identify which media is playing", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 50 * 60 * 1000), // Started 50 minutes ago
      };

      const mediaList = [
        { media: { durationMs: 20 * 60 * 1000 } }, // 20 minutes
        { media: { durationMs: 20 * 60 * 1000 } }, // 20 minutes
        { media: { durationMs: 20 * 60 * 1000 } }, // 20 minutes
      ];

      const position = calculateChannelPosition(channel, mediaList);

      // 50 minutes elapsed: first 20 (media 0), next 20 (media 1), next 10 (media 2)
      expect(position.currentMediaIndex).toBe(2);
      expect(position.positionInMediaMs).toBeGreaterThan(9 * 60 * 1000);
      expect(position.positionInMediaMs).toBeLessThan(11 * 60 * 1000);
    });

    it("should handle edge case with zero duration", () => {
      const channel = {
        virtualStartTime: new Date(),
      };

      const mediaList: Array<{ media: { durationMs: number } }> = [];

      const position = calculateChannelPosition(channel, mediaList);

      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBe(0);
      expect(position.totalDurationMs).toBe(0);
    });

    it("should handle very recent start time", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 5000), // Started 5 seconds ago
      };

      const mediaList = [
        { media: { durationMs: 60 * 60 * 1000 } }, // 1 hour
      ];

      const position = calculateChannelPosition(channel, mediaList);

      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBeGreaterThan(4000);
      expect(position.positionInMediaMs).toBeLessThan(6000);
    });

    it("should handle multiple loops correctly", () => {
      const channel = {
        virtualStartTime: new Date(Date.now() - 5 * 60 * 60 * 1000), // Started 5 hours ago
      };

      const mediaList = [
        { media: { durationMs: 60 * 60 * 1000 } }, // 1 hour
      ];

      const position = calculateChannelPosition(channel, mediaList);

      // After 5 hours with 1-hour content, should be at start of 6th loop
      expect(position.currentMediaIndex).toBe(0);
      expect(position.positionInMediaMs).toBe(0);
    });
  });
});
