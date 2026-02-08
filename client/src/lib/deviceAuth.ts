/**
 * Device-based authentication system
 * Generates a unique device ID and stores it in localStorage
 * No OAuth or account management needed
 */

const DEVICE_ID_KEY = "mytv_device_id";

/**
 * Generate a unique device ID
 */
function generateDeviceId(): string {
  return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get or create device ID
 */
export function getDeviceId(): string {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);

  if (!deviceId) {
    deviceId = generateDeviceId();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }

  return deviceId;
}

/**
 * Clear device ID (for testing or reset)
 */
export function clearDeviceId(): void {
  localStorage.removeItem(DEVICE_ID_KEY);
}

/**
 * Check if device is authenticated
 */
export function isDeviceAuthenticated(): boolean {
  return !!localStorage.getItem(DEVICE_ID_KEY);
}
