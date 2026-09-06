import "server-only";

import { del, get } from "@vercel/blob";

import {
  isSupportedMediaFile,
  MAX_MEDIA_FILE_SIZE,
} from "@/lib/video-to-blog/schema";

export const recordingBlobPathPrefix = "recordings";

export function recordingBlobUserPrefix(userId: string): string {
  return `${recordingBlobPathPrefix}/${userId}/`;
}

export function isOwnedRecordingBlobUrl(blobUrl: string, userId: string): boolean {
  try {
    const url = new URL(blobUrl);
    const pathname = decodeURIComponent(url.pathname.replace(/^\//, ""));

    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".private.blob.vercel-storage.com") &&
      pathname.startsWith(recordingBlobUserPrefix(userId))
    );
  } catch {
    return false;
  }
}

export async function getRecordingFromBlob(blobUrl: string, userId: string) {
  if (!isOwnedRecordingBlobUrl(blobUrl, userId)) {
    throw new Error("This recording does not belong to the signed-in user.");
  }

  const result = await get(blobUrl, { access: "private", useCache: false });

  if (!result || result.statusCode !== 200) {
    throw new Error("The uploaded recording could not be found.");
  }

  if (!result.blob.pathname.startsWith(recordingBlobUserPrefix(userId))) {
    throw new Error("This recording does not belong to the signed-in user.");
  }

  if (result.blob.size === 0 || result.blob.size > MAX_MEDIA_FILE_SIZE) {
    throw new Error("The uploaded recording has an invalid size.");
  }

  const filename = result.blob.pathname.split("/").at(-1) ?? "recording";
  const file = new File([], filename, { type: result.blob.contentType });

  if (!isSupportedMediaFile(file)) {
    throw new Error("The uploaded recording has an unsupported file type.");
  }

  const bytes = await new Response(result.stream).arrayBuffer();
  return new File([bytes], filename, { type: result.blob.contentType });
}

export async function deleteRecordingBlob(blobUrl: string): Promise<void> {
  await del(blobUrl);
}
