"use client";

import { useAuth } from "@clerk/nextjs";
import { uploadPresigned } from "@vercel/blob/client";
import {
  AudioLines,
  Check,
  ChevronDown,
  Clipboard,
  FileText,
  Film,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  MAX_DIRECT_MEDIA_FILE_SIZE,
  MAX_MEDIA_FILE_SIZE_LABEL,
  mediaFileSchema,
  type VideoToBlogResult,
} from "@/lib/video-to-blog/schema";
import { cn } from "@/lib/utils";

type ErrorResponse = {
  success?: false;
  error?: { code?: string; message?: string };
};

const processingStages = [
  "Uploading and validating media…",
  "Transcribing your recording…",
  "Shaping the transcript into a blog…",
  "Finalizing your article…",
] as const;

function formatFileSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function PlainArticle({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter(Boolean);

  return (
    <div className="space-y-5 text-[0.98rem] leading-8 text-[#413648]">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        const isSectionHeading =
          !trimmed.includes("\n") &&
          trimmed.length <= 80 &&
          !/[.!?]$/.test(trimmed);

        if (isSectionHeading) {
          return (
            <h2 className="pt-4 text-2xl font-bold tracking-[-0.03em] text-[#291f32]" key={index}>
              {trimmed}
            </h2>
          );
        }
        return <p className="whitespace-pre-line" key={index}>{trimmed}</p>;
      })}
    </div>
  );
}

function ResultView({
  result,
  onReset,
}: {
  result: VideoToBlogResult;
  onReset: () => void;
}) {
  const [copied, setCopied] = useState<"blog" | "transcript" | null>(null);

  async function copyText(kind: "blog" | "transcript", text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  }

  const blogCopy = `${result.blog.title}\n\n${result.blog.content}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[1.6rem] border border-emerald-200 bg-emerald-50/80 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-emerald-600 text-white">
            <Check aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="font-bold text-emerald-950">Your article is ready</p>
            <p className="text-sm text-emerald-800">Review, copy, and make it yours.</p>
          </div>
        </div>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-emerald-300 bg-white px-4 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100"
          onClick={onReset}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Upload another
        </button>
      </div>

      <article className="rounded-[1.8rem] border border-[#e1d7e9] bg-white p-6 shadow-[0_22px_70px_rgba(61,39,82,0.08)] sm:p-9">
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#7650b7]">
          <span>{result.blog.estimatedReadingTime} min read</span>
          <span>Article slug: {result.blog.slug}</span>
        </div>
        <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.045em] text-[#291f32] sm:text-5xl">
          {result.blog.title}
        </h1>
        <p className="mt-5 text-lg leading-8 text-[#675a70]">{result.blog.excerpt}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {result.blog.keywords.map((keyword) => (
            <span
              className="rounded-full bg-[#f2eafe] px-3 py-1.5 text-xs font-semibold text-[#6840a7]"
              key={keyword}
            >
              {keyword}
            </span>
          ))}
        </div>

        <div className="mt-7 rounded-2xl border border-[#e8dfed] bg-[#faf8fb] p-4">
          <p className="text-[0.68rem] font-bold tracking-[0.14em] text-[#7650b7] uppercase">
            SEO description
          </p>
          <p className="mt-2 text-sm leading-6 text-[#665a6c]">{result.blog.metaDescription}</p>
        </div>

        <div className="my-9 h-px bg-[#ebe4ef]" />
        <PlainArticle content={result.blog.content} />

        <button
          className="mt-9 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#34273f] px-5 text-sm font-bold text-white transition hover:bg-[#4b365a]"
          onClick={() => void copyText("blog", blogCopy)}
          type="button"
        >
          {copied === "blog" ? <Check className="size-4" /> : <Clipboard className="size-4" />}
          {copied === "blog" ? "Copied" : "Copy blog"}
        </button>
      </article>

      <details className="group rounded-[1.5rem] border border-[#e1d7e9] bg-white p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-[#34273f]">
          <span className="flex items-center gap-2">
            <AudioLines aria-hidden="true" className="size-4 text-[#7650b7]" />
            View transcript
          </span>
          <ChevronDown className="size-4 transition group-open:rotate-180" />
        </summary>
        <p className="mt-5 whitespace-pre-wrap border-t border-[#ebe4ef] pt-5 text-sm leading-7 text-[#665a6c]">
          {result.transcript}
        </p>
        <button
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#d9cde3] px-4 text-sm font-bold text-[#5f4774] transition hover:bg-[#f5effb]"
          onClick={() => void copyText("transcript", result.transcript)}
          type="button"
        >
          {copied === "transcript" ? <Check className="size-4" /> : <Clipboard className="size-4" />}
          {copied === "transcript" ? "Copied" : "Copy transcript"}
        </button>
      </details>
    </div>
  );
}

export function VideoToBlogStudio() {
  const { userId } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<VideoToBlogResult | null>(null);

  useEffect(() => {
    if (!isProcessing) return;
    const timer = window.setInterval(
      () => setStage((current) => Math.min(current + 1, processingStages.length - 1)),
      7_000,
    );
    return () => window.clearInterval(timer);
  }, [isProcessing]);

  function chooseFile(nextFile: File | undefined) {
    setRequestError(null);
    setResult(null);
    if (!nextFile) {
      setFile(null);
      setFileError(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const parsed = mediaFileSchema.safeParse(nextFile);
    if (!parsed.success) {
      setFile(null);
      setFileError(parsed.error.issues[0]?.message ?? "Choose a valid media file.");
      return;
    }

    setFile(parsed.data);
    setFileError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isProcessing) return;

    const formData = new FormData(event.currentTarget);
    setRequestError(null);
    setIsProcessing(true);
    setStage(0);

    try {
      if (!userId) throw new Error("Sign in before uploading a recording.");

      let response: Response;
      let uploadedBlobUrl: string | null = null;

      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const blob = await uploadPresigned(
          `recordings/${userId}/${crypto.randomUUID()}-${safeName}`,
          file,
          {
            access: "private",
            contentType: file.type || undefined,
            handleUploadUrl: "/api/video-to-blog/upload",
            multipart: true,
            onUploadProgress: ({ percentage }) => {
              if (percentage >= 100) setStage(1);
            },
          },
        );

        uploadedBlobUrl = blob.url;
      } catch (uploadError) {
        if (file.size > MAX_DIRECT_MEDIA_FILE_SIZE) {
          throw new Error(
            "Recording storage is not connected to this production deployment. Connect the private Blob store to Production and redeploy.",
            { cause: uploadError },
          );
        }
      }

      if (uploadedBlobUrl) {
        response = await fetch("/api/video-to-blog", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            blobUrl: uploadedBlobUrl,
            language: formData.get("language"),
            tone: formData.get("tone"),
            length: formData.get("length"),
            targetAudience: formData.get("targetAudience"),
            additionalInstructions: formData.get("additionalInstructions"),
          }),
        });
      } else {
        // Small recordings can safely use the Function without crossing
        // Vercel's request-body limit when Blob has not been configured yet.
        formData.set("file", file);
        setStage(1);
        response = await fetch("/api/video-to-blog", {
          method: "POST",
          body: formData,
        });
      }
      const payload = (await response.json().catch(() => ({}))) as
        | { success: true; data: VideoToBlogResult }
        | ErrorResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "The recording could not be processed. Please try again.",
        );
      }

      setResult(payload.data);
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "The recording could not be processed. Please try again.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  function reset() {
    setFile(null);
    setFileError(null);
    setRequestError(null);
    setResult(null);
    setStage(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  if (result) return <ResultView onReset={reset} result={result} />;

  return (
    <form className="space-y-6" onSubmit={submit}>
      <div
        className={cn(
          "relative grid min-h-64 place-items-center rounded-[1.8rem] border-2 border-dashed px-6 py-10 text-center transition",
          isDragging
            ? "border-[#7650b7] bg-[#f0e7fc]"
            : "border-[#cdbce0] bg-[#faf7fd] hover:border-[#9c7bc3] hover:bg-[#f7f1fc]",
          fileError && "border-rose-300 bg-rose-50",
        )}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          if (event.currentTarget === event.target) setIsDragging(false);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          chooseFile(event.dataTransfer.files[0]);
        }}
      >
        <input
          accept="audio/*,video/mp4,video/mpeg,video/webm,.flac,.m4a,.mp3,.mp4,.mpeg,.mpga,.ogg,.wav,.webm"
          className="sr-only"
          disabled={isProcessing}
          name="file"
          onChange={(event) => chooseFile(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />

        {file ? (
          <div className="w-full max-w-md">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaddfb] text-[#6d3fc0]">
              {file.type.startsWith("video/") ? <Film className="size-6" /> : <AudioLines className="size-6" />}
            </span>
            <p className="mt-4 truncate font-bold text-[#302539]">{file.name}</p>
            <p className="mt-1 text-sm text-[#786c80]">{formatFileSize(file.size)} · Ready to process</p>
            <button
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dacde5] bg-white px-4 text-sm font-bold text-[#5f4774] hover:bg-[#f3ecf9]"
              disabled={isProcessing}
              onClick={() => chooseFile(undefined)}
              type="button"
            >
              <X className="size-4" /> Remove
            </button>
          </div>
        ) : (
          <div>
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-white text-[#7650b7] shadow-[0_12px_32px_rgba(85,50,109,0.12)]">
              <UploadCloud aria-hidden="true" className="size-7" />
            </span>
            <p className="mt-5 text-lg font-bold text-[#302539]">Drop your recording here</p>
            <p className="mt-2 text-sm leading-6 text-[#786c80]">MP3, MP4, M4A, WAV, OGG, FLAC, MPEG, or WebM · Maximum {MAX_MEDIA_FILE_SIZE_LABEL}</p>
            <button
              className="mt-5 min-h-11 rounded-full bg-[#34273f] px-5 text-sm font-bold text-white hover:bg-[#4b365a]"
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              Choose audio or video
            </button>
          </div>
        )}
      </div>

      {fileError ? <p className="text-sm font-semibold text-rose-700">{fileError}</p> : null}

      <div className="grid gap-5 rounded-[1.5rem] border border-[#e1d7e9] bg-white p-5 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-bold text-[#493b52]">
          Writing tone
          <select className="min-h-12 rounded-xl border border-[#d9cde3] bg-white px-3 font-medium outline-none focus:border-[#7650b7] focus:ring-3 focus:ring-[#7650b7]/15" defaultValue="professional" name="tone">
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="educational">Educational</option>
            <option value="technical">Technical</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-bold text-[#493b52]">
          Article length
          <select className="min-h-12 rounded-xl border border-[#d9cde3] bg-white px-3 font-medium outline-none focus:border-[#7650b7] focus:ring-3 focus:ring-[#7650b7]/15" defaultValue="medium" name="length">
            <option value="short">Short · 500–800 words</option>
            <option value="medium">Medium · 800–1,500 words</option>
            <option value="long">Long · 1,500–2,500 words</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-bold text-[#493b52]">
          Spoken language <span className="font-normal text-[#8a7d91]">(optional)</span>
          <input className="min-h-12 rounded-xl border border-[#d9cde3] px-3 font-medium outline-none placeholder:text-[#a79dab] focus:border-[#7650b7] focus:ring-3 focus:ring-[#7650b7]/15" maxLength={2} name="language" placeholder="Auto-detect, or enter en, ur…" />
        </label>
        <label className="grid gap-2 text-sm font-bold text-[#493b52]">
          Target audience <span className="font-normal text-[#8a7d91]">(optional)</span>
          <input className="min-h-12 rounded-xl border border-[#d9cde3] px-3 font-medium outline-none placeholder:text-[#a79dab] focus:border-[#7650b7] focus:ring-3 focus:ring-[#7650b7]/15" maxLength={120} name="targetAudience" placeholder="e.g. first-time founders" />
        </label>
        <label className="grid gap-2 text-sm font-bold text-[#493b52] sm:col-span-2">
          Additional guidance <span className="font-normal text-[#8a7d91]">(optional)</span>
          <textarea className="min-h-24 resize-y rounded-xl border border-[#d9cde3] p-3 font-medium outline-none placeholder:text-[#a79dab] focus:border-[#7650b7] focus:ring-3 focus:ring-[#7650b7]/15" maxLength={500} name="additionalInstructions" placeholder="Topics to emphasize, formatting preferences, or context for the editor." />
        </label>
      </div>

      {isProcessing ? (
        <div aria-live="polite" className="rounded-[1.4rem] border border-violet-200 bg-violet-50 p-5">
          <p className="flex items-center gap-3 font-bold text-violet-950">
            <LoaderCircle className="size-5 animate-spin" /> {processingStages[stage]}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            {processingStages.map((label, index) => (
              <span className={cn("flex items-center gap-2 text-xs", index <= stage ? "font-bold text-violet-800" : "text-violet-400")} key={label}>
                <span className={cn("size-2 rounded-full", index <= stage ? "bg-violet-600" : "bg-violet-200")} />
                {label.replace("…", "")}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {requestError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold leading-6 text-rose-800" role="alert">
          {requestError}
        </div>
      ) : null}

      <button
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#6d28d9] px-6 text-base font-bold text-white shadow-[0_14px_30px_rgba(109,40,217,0.24)] transition hover:bg-[#5b21b6] disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!file || Boolean(fileError) || isProcessing}
        type="submit"
      >
        {isProcessing ? <LoaderCircle className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
        {isProcessing ? "Creating your article…" : "Generate blog"}
      </button>

      <p className="flex items-center justify-center gap-2 text-center text-xs text-[#82758a]">
        <FileText aria-hidden="true" className="size-3.5" />
        Your recording is uploaded privately and deleted after processing.
      </p>
    </form>
  );
}
