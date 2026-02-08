import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import { getDb } from "./db";

/**
 * Authenticate a device and return or create a user
 * This replaces OAuth with simple device-based authentication
 */
export async function authenticateDevice(deviceId: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  // Use device ID as the openId (unique identifier)
  const existingUser = await db
    .select()
    .from(users)
    .where(eq(users.openId, deviceId))
    .limit(1);

  if (existingUser.length > 0) {
    // Update last signed in
    await db
      .update(users)
      .set({ lastSignedIn: new Date() })
      .where(eq(users.openId, deviceId));

    return existingUser[0];
  }

  // Create new user for this device
  const result = await db.insert(users).values({
    openId: deviceId,
    name: `Device ${deviceId.substring(0, 8)}`,
    role: "user",
    lastSignedIn: new Date(),
  });

  // Fetch and return the created user
  const newUser = await db
    .select()
    .from(users)
    .where(eq(users.openId, deviceId))
    .limit(1);

  return newUser[0];
}
