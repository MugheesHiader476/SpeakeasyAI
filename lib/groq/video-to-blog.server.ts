import "server-only";

import { APIError, toFile } from "groq-sdk";
import { ZodError } from "zod";

import { createVideoToBlogPrompt, videoToBlogSystemPrompt } from "@/lib/groq/blog-prompt";
import { getGroqClient, GroqConfigurationError } from "@/lib/groq/client.server";
import {
  generatedBlogSchema,
  transcriptionSchema,
  type GeneratedBlog,
  type VideoToBlogSettings,
} from "@/lib/video-to-blog/schema";

export type VideoToBlogErrorCode =
  | "MISSING_API_KEY"
  | "FILE_TOO_LARGE"
  | "TRANSCRIPTION_FAILED"
  | "EMPTY_TRANSCRIPT"
  | "BLOG_GENERATION_FAILED"
  | "INVALID_MODEL_OUTPUT"
  | "RATE_LIMITED";

export class VideoToBlogServiceError extends Error {
  constructor(
    readonly code: VideoToBlogErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "VideoToBlogServiceError";
  }
}

function mapGroqError(error: unknown, operation: "transcription" | "generation") {
  if (error instanceof GroqConfigurationError) {
    return new VideoToBlogServiceError(
      "MISSING_API_KEY",
      "Video-to-blog generation is not configured yet.",
      503,
    );
  }

  if (error instanceof APIError) {
    if (operation === "transcription" && error.status === 413) {
      return new VideoToBlogServiceError(
        "FILE_TOO_LARGE",
        "File exceeds the 25 MB transcription limit. Please upload a smaller or compressed video/audio file.",
        413,
      );
    }
    if (error.status === 429) {
      return new VideoToBlogServiceError(
        "RATE_LIMITED",
        "The AI service is temporarily rate-limited. Please try again shortly.",
        429,
      );
    }
    if (error.status === 401 || error.status === 403) {
      return new VideoToBlogServiceError(
        "MISSING_API_KEY",
        "Video-to-blog generation is temporarily unavailable.",
        503,
      );
    }
  }

  return new VideoToBlogServiceError(
    operation === "transcription" ? "TRANSCRIPTION_FAILED" : "BLOG_GENERATION_FAILED",
    operation === "transcription"
      ? "We could not transcribe this media file. Please try again."
      : "We could not generate the blog article. Please try again.",
    502,
  );
}

export async function transcribeMedia(
  file: File,
  language?: string,
): Promise<string> {
  try {
    const groq = getGroqClient();
    const upload = await toFile(Buffer.from(await file.arrayBuffer()), file.name, {
      type: file.type || "application/octet-stream",
    });
    const response = await groq.audio.transcriptions.create({
      file: upload,
      model: "whisper-large-v3-turbo",
      response_format: "json",
      temperature: 0,
      ...(language ? { language } : {}),
    });
    const parsed = transcriptionSchema.safeParse(response);

    if (!parsed.success) {
      throw new VideoToBlogServiceError(
        "EMPTY_TRANSCRIPT",
        "No speech could be detected in this media file.",
        422,
      );
    }

    return parsed.data.text;
  } catch (error) {
    if (error instanceof VideoToBlogServiceError) throw error;
    throw mapGroqError(error, "transcription");
  }
}

const generatedBlogJsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    slug: { type: "string" },
    excerpt: { type: "string" },
    metaDescription: { type: "string" },
    content: { type: "string" },
    keywords: { type: "array", items: { type: "string" } },
    estimatedReadingTime: { type: "integer" },
  },
  required: [
    "title",
    "slug",
    "excerpt",
    "metaDescription",
    "content",
    "keywords",
    "estimatedReadingTime",
  ],
  additionalProperties: false,
} as const;

const outputTokenTargets: Record<VideoToBlogSettings["length"], number> = {
  short: 2_000,
  medium: 3_500,
  long: 6_000,
};

function normalizePlainText(value: string): string {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/\\([\\`*_{}\[\]()#+\-.!])/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\\/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeGeneratedBlog(blog: GeneratedBlog): GeneratedBlog {
  return generatedBlogSchema.parse({
    ...blog,
    title: normalizePlainText(blog.title),
    excerpt: normalizePlainText(blog.excerpt),
    metaDescription: normalizePlainText(blog.metaDescription),
    content: normalizePlainText(blog.content),
    keywords: [...new Set(blog.keywords.map(normalizePlainText))].filter(Boolean),
  });
}

async function requestGeneratedBlog(
  transcript: string,
  settings: VideoToBlogSettings,
  validationFeedback?: string,
): Promise<GeneratedBlog> {
  const groq = getGroqClient();
  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      { role: "system", content: videoToBlogSystemPrompt },
      {
        role: "user",
        content: createVideoToBlogPrompt(transcript, settings, validationFeedback),
      },
    ],
    reasoning_effort: "low",
    temperature: 0.3,
    max_completion_tokens: outputTokenTargets[settings.length],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "generated_blog_article",
        strict: true,
        schema: generatedBlogJsonSchema,
      },
    },
  });
  const content = completion.choices[0]?.message.content;

  if (!content) throw new SyntaxError("Groq returned an empty structured response.");

  const json = JSON.parse(content) as unknown;
  return normalizeGeneratedBlog(generatedBlogSchema.parse(json));
}

export async function generateBlogFromTranscript(
  transcript: string,
  settings: VideoToBlogSettings,
): Promise<GeneratedBlog> {
  try {
    return await requestGeneratedBlog(transcript, settings);
  } catch (firstError) {
    if (!(firstError instanceof ZodError || firstError instanceof SyntaxError)) {
      throw mapGroqError(firstError, "generation");
    }

    try {
      return await requestGeneratedBlog(
        transcript,
        settings,
        "The previous result failed application validation. Ensure every field is non-empty, the slug is lowercase kebab-case, content is at least 100 characters, estimatedReadingTime is a positive integer, and all reader-facing text is plain text without Markdown symbols.",
      );
    } catch (retryError) {
      if (retryError instanceof APIError || retryError instanceof GroqConfigurationError) {
        throw mapGroqError(retryError, "generation");
      }
      throw new VideoToBlogServiceError(
        "INVALID_MODEL_OUTPUT",
        "The generated article could not be validated. Please try again.",
        502,
      );
    }
  }
}
