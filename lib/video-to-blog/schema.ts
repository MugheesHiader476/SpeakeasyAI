import { z } from "zod";

export const MAX_MEDIA_FILE_SIZE = 25 * 1024 * 1024;
export const MAX_MEDIA_FILE_SIZE_LABEL = "25 MB";
// Leave room for multipart boundaries beneath Vercel's 4.5 MB request limit.
export const MAX_DIRECT_MEDIA_FILE_SIZE = 4 * 1024 * 1024;

export const supportedMediaMimeTypes = new Set([
  "audio/flac",
  "audio/m4a",
  "audio/mp3",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
  "audio/x-m4a",
  "audio/x-flac",
  "audio/x-wav",
  "video/mp4",
  "video/mpeg",
  "video/webm",
]);

const supportedMediaExtensionPattern =
  /\.(?:flac|m4a|mp3|mp4|mpeg|mpga|ogg|wav|webm)$/i;

export const toneSchema = z.enum([
  "professional",
  "casual",
  "educational",
  "technical",
]);
export const blogLengthSchema = z.enum(["short", "medium", "long"]);

const optionalTrimmedString = (maximum: number) =>
  z.preprocess(
    (value) =>
      value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z.string().trim().max(maximum).optional(),
  );

export const videoToBlogSettingsSchema = z.object({
  language: z.preprocess(
    (value) =>
      value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z]{2}$/, "Language must be a two-letter ISO code.")
      .optional(),
  ),
  tone: toneSchema.default("professional"),
  length: blogLengthSchema.default("medium"),
  targetAudience: optionalTrimmedString(120),
  additionalInstructions: optionalTrimmedString(500),
});

export function isSupportedMediaFile(file: File): boolean {
  if (supportedMediaMimeTypes.has(file.type.toLowerCase())) return true;

  return (
    (!file.type || file.type === "application/octet-stream") &&
    supportedMediaExtensionPattern.test(file.name)
  );
}

export const mediaFileSchema = z
  .custom<File>((value) => typeof File !== "undefined" && value instanceof File, {
    message: "Choose a video or audio file.",
  })
  .superRefine((file, context) => {
    if (typeof File === "undefined" || !(file instanceof File)) return;

    if (file.size === 0) {
      context.addIssue({ code: "custom", message: "The selected file is empty." });
    }
    if (file.size > MAX_MEDIA_FILE_SIZE) {
      context.addIssue({
        code: "custom",
        message:
          "File exceeds the 25 MB transcription limit. Please upload a smaller or compressed video/audio file.",
      });
    }
    if (!isSupportedMediaFile(file)) {
      context.addIssue({
        code: "custom",
        message: "Unsupported file type. Use MP3, MP4, M4A, WAV, OGG, FLAC, MPEG, or WebM.",
      });
    }
  });

export const videoToBlogInputSchema = videoToBlogSettingsSchema.extend({
  file: mediaFileSchema,
});

export const videoToBlogBlobInputSchema = videoToBlogSettingsSchema.extend({
  blobUrl: z.url(),
});

export const transcriptionSchema = z.object({
  text: z.string().trim().min(1, "No speech could be detected in this media file.").max(400_000),
});

export const generatedBlogSchema = z.object({
  title: z.string().trim().min(5).max(140),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().trim().min(20).max(400),
  metaDescription: z.string().trim().min(20).max(180),
  content: z.string().trim().min(100),
  keywords: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
  estimatedReadingTime: z.number().int().positive().max(120),
});

export const videoToBlogResultSchema = z.object({
  transcript: z.string().min(1),
  blog: generatedBlogSchema,
});

export type VideoToBlogSettings = z.infer<typeof videoToBlogSettingsSchema>;
export type GeneratedBlog = z.infer<typeof generatedBlogSchema>;
export type VideoToBlogResult = z.infer<typeof videoToBlogResultSchema>;
