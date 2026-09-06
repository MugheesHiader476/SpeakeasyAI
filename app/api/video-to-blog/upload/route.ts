import { auth } from "@clerk/nextjs/server";
import { issueSignedToken } from "@vercel/blob";
import {
  handleUploadPresigned,
  type HandleUploadPresignedBody,
} from "@vercel/blob/client";

import { recordingBlobUserPrefix } from "@/lib/video-to-blog/blob.server";
import {
  MAX_MEDIA_FILE_SIZE,
  supportedMediaMimeTypes,
} from "@/lib/video-to-blog/schema";

export const runtime = "nodejs";

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: HandleUploadPresignedBody;

  try {
    body = (await request.json()) as HandleUploadPresignedBody;
  } catch {
    return Response.json({ error: "Invalid upload request." }, { status: 400 });
  }

  try {
    if (
      !process.env.BLOB_STORE_ID?.trim() ||
      !process.env.BLOB_WEBHOOK_PUBLIC_KEY?.trim()
    ) {
      return Response.json(
        {
          error:
            "Recording storage is not connected to this deployment. Connect the Blob store to Production and redeploy.",
        },
        { status: 503 },
      );
    }

    const response = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        const { userId } = await auth();

        if (!userId) throw new Error("Sign in before uploading a recording.");
        if (!isSameOrigin(request)) {
          throw new Error("This upload request did not come from SpeakEasy.");
        }
        if (!pathname.startsWith(recordingBlobUserPrefix(userId))) {
          throw new Error("Invalid recording destination.");
        }

        const validUntil = Date.now() + 15 * 60 * 1_000;
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          allowedContentTypes: [...supportedMediaMimeTypes],
          maximumSizeInBytes: MAX_MEDIA_FILE_SIZE,
          validUntil,
        });

        return {
          token,
          urlOptions: {
            allowedContentTypes: [...supportedMediaMimeTypes],
            maximumSizeInBytes: MAX_MEDIA_FILE_SIZE,
            addRandomSuffix: true,
            validUntil,
            tokenPayload: userId,
          },
        };
      },
    });

    return Response.json(response);
  } catch (error) {
    console.error("Recording upload authorization failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return Response.json(
      { error: error instanceof Error ? error.message : "Upload could not be authorized." },
      { status: 400 },
    );
  }
}
