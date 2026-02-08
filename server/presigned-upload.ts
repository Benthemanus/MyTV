/**
 * Presigned URL generation for direct browser-to-S3 uploads
 * This avoids the "out of memory" issue by letting the browser upload directly to S3
 */

import { ENV } from './_core/env';

type PresignedUrlConfig = { baseUrl: string; apiKey: string };

function getPresignedConfig(): PresignedUrlConfig {
  const baseUrl = ENV.forgeApiUrl;
  const apiKey = ENV.forgeApiKey;

  if (!baseUrl || !apiKey) {
    throw new Error(
      "Storage proxy credentials missing: set BUILT_IN_FORGE_API_URL and BUILT_IN_FORGE_API_KEY"
    );
  }

  return { baseUrl: baseUrl.replace(/\/+$/, ""), apiKey };
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith("/") ? value : `${value}/`;
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function buildAuthHeaders(apiKey: string): HeadersInit {
  return { Authorization: `Bearer ${apiKey}` };
}

/**
 * Generate a presigned URL for direct browser upload to S3
 * The browser can then PUT the file directly to this URL
 */
export async function generatePresignedUploadUrl(
  relKey: string,
  contentType: string
): Promise<{ url: string; key: string }> {
  const { baseUrl, apiKey } = getPresignedConfig();
  const key = normalizeKey(relKey);

  const presignedApiUrl = new URL(
    "v1/storage/presignedUploadUrl",
    ensureTrailingSlash(baseUrl)
  );
  presignedApiUrl.searchParams.set("path", key);
  presignedApiUrl.searchParams.set("contentType", contentType);

  const response = await fetch(presignedApiUrl, {
    method: "GET",
    headers: buildAuthHeaders(apiKey),
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(
      `Failed to generate presigned URL (${response.status}): ${message}`
    );
  }

  const data = await response.json();
  return {
    url: data.url,
    key,
  };
}

/**
 * Upload file directly to presigned URL
 * This is called from the browser to upload the file directly to S3
 */
export async function uploadToPresignedUrl(
  presignedUrl: string,
  file: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  const response = await fetch(presignedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
    },
    body: file as any,
  });

  if (!response.ok) {
    throw new Error(
      `Upload to presigned URL failed (${response.status}): ${await response.text()}`
    );
  }
}
