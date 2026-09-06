import { auth } from "@clerk/nextjs/server";
import { ZodError } from "zod";

import {
  generateBlogFromTranscript,
  transcribeMedia,
  VideoToBlogServiceError,
} from "@/lib/groq/video-to-blog.server";
import {
  deleteRecordingBlob,
  getRecordingFromBlob,
  isOwnedRecordingBlobUrl,
} from "@/lib/video-to-blog/blob.server";
import {
  videoToBlogBlobInputSchema,
  videoToBlogResultSchema,
} from "@/lib/video-to-blog/schema";

export const runtime = "nodejs";
export const maxDuration = 300;

type ApiErrorCode =
  | "UNAUTHORIZED"
  | "INVALID_REQUEST"
  | "INVALID_FILE"
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "EMPTY_FILE"
  | "INTERNAL_ERROR";

const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
};

function errorResponse(code: ApiErrorCode | VideoToBlogServiceError["code"], message: string, status: number) {
  return Response.json(
    { success: false, error: { code, message } },
    { status, headers: responseHeaders },
  );
}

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
  const { userId } = await auth();
  if (!userId) {
    return errorResponse("UNAUTHORIZED", "Sign in before generating a blog.", 401);
  }

  if (!isSameOrigin(request)) {
    return errorResponse("INVALID_REQUEST", "This request did not come from SpeakEasy.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_REQUEST", "Submit a valid recording request.", 400);
  }

  const parsed = videoToBlogBlobInputSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(
      "INVALID_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid upload settings.",
      400,
    );
  }

  const { blobUrl, ...settings } = parsed.data;
  const canDeleteBlob = isOwnedRecordingBlobUrl(blobUrl, userId);

  try {
    const file = await getRecordingFromBlob(blobUrl, userId);
    const transcript = await transcribeMedia(file, settings.language);
    const blog = await generateBlogFromTranscript(transcript, settings);
    const result = videoToBlogResultSchema.parse({ transcript, blog });

    return Response.json(
      { success: true, data: result },
      { headers: responseHeaders },
    );
  } catch (error) {
    if (error instanceof VideoToBlogServiceError) {
      console.error("Video-to-blog pipeline failed", { code: error.code });
      return errorResponse(error.code, error.message, error.status);
    }
    if (error instanceof ZodError) {
      return errorResponse(
        "INVALID_MODEL_OUTPUT",
        "The generated article could not be validated. Please try again.",
        502,
      );
    }

    console.error("Video-to-blog pipeline failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return errorResponse("INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
  } finally {
    if (canDeleteBlob) {
      await deleteRecordingBlob(blobUrl).catch((error) => {
        console.error("Uploaded recording cleanup failed", {
          error: error instanceof Error ? error.name : "UnknownError",
        });
      });
    }
  }
}
