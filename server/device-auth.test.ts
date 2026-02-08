import { describe, expect, it, beforeEach } from "vitest";
import { authenticateDevice } from "./device-auth";

describe("Device Authentication", () => {
  describe("authenticateDevice", () => {
    it("should create a new user for a new device ID", async () => {
      const deviceId = `test_device_${Date.now()}`;
      const user = await authenticateDevice(deviceId);

      expect(user).toBeDefined();
      expect(user.openId).toBe(deviceId);
      expect(user.role).toBe("user");
      expect(user.name).toContain("Device");
    });

    it("should return existing user for same device ID", async () => {
      const deviceId = `test_device_${Date.now()}_existing`;
      
      // First authentication
      const user1 = await authenticateDevice(deviceId);
      
      // Second authentication with same device ID
      const user2 = await authenticateDevice(deviceId);

      expect(user1.id).toBe(user2.id);
      expect(user1.openId).toBe(user2.openId);
    });

    it("should update lastSignedIn on re-authentication", async () => {
      const deviceId = `test_device_${Date.now()}_signin`;
      
      const user1 = await authenticateDevice(deviceId);
      const firstSignIn = user1.lastSignedIn;

      // Wait a bit and authenticate again
      await new Promise(resolve => setTimeout(resolve, 100));
      const user2 = await authenticateDevice(deviceId);

      expect(user2.lastSignedIn.getTime()).toBeGreaterThanOrEqual(firstSignIn.getTime());
    });

    it("should handle multiple different device IDs", async () => {
      const deviceId1 = `test_device_${Date.now()}_1`;
      const deviceId2 = `test_device_${Date.now()}_2`;

      const user1 = await authenticateDevice(deviceId1);
      const user2 = await authenticateDevice(deviceId2);

      expect(user1.id).not.toBe(user2.id);
      expect(user1.openId).not.toBe(user2.openId);
    });
  });
});
