"use client";

import {
  ArrowRight,
  AudioLines,
  Check,
  FileText,
  Film,
  RotateCcw,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const stages = [
  { label: "Source", detail: "Recording ready" },
  { label: "Upload", detail: "File validated" },
  { label: "Listen", detail: "Speech transcribed" },
  { label: "Shape", detail: "Story structured" },
  { label: "Ready", detail: "Draft complete" },
] as const;

const waveform = [
  18, 34, 24, 46, 68, 38, 56, 30, 74, 52, 32, 62, 84, 44, 68, 36, 58, 28,
  48, 72, 40, 62, 30, 50,
];

type SourceType = "audio" | "video";

export function TransformationDemo() {
  const [phase, setPhase] = useState(4);
  const [source, setSource] = useState<SourceType>("audio");
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (mediaQuery.matches) return;

    if (!isAutoPlaying) return;

    const timer = window.setInterval(() => {
      setPhase((current) => (current >= 4 ? 0 : current + 1));
    }, 1900);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--spotlight-x",
      `${event.clientX - rect.left}px`,
    );
    event.currentTarget.style.setProperty(
      "--spotlight-y",
      `${event.clientY - rect.top}px`,
    );
  }

  function resumeIfFocusLeft(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsAutoPlaying(true);
    }
  }

  function replay() {
    setPhase(0);
    setIsAutoPlaying(true);
  }

  return (
    <div
      ref={demoRef}
      className="studio-shell group/studio"
      onPointerMove={handlePointerMove}
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
      onFocusCapture={() => setIsAutoPlaying(false)}
      onBlurCapture={resumeIfFocusLeft}
      aria-label="Interactive preview of a recording becoming a blog post"
    >
      <p className="sr-only">
        A five-step preview: choose an audio or video source, validate the file,
        transcribe the speech, shape the story, and finish a polished draft.
      </p>

      <div className="studio-spotlight" aria-hidden="true" />

      <div className="studio-browserbar">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-[#ff8f72]" />
          <span className="size-2 rounded-full bg-[#f8c65c]" />
          <span className="size-2 rounded-full bg-[#76c893]" />
        </div>
        <div className="studio-address">
          <Sparkles className="size-3 text-violet-600" aria-hidden="true" />
          speakeasy.ai/studio
        </div>
        <span className="hidden text-[0.66rem] font-semibold tracking-[0.16em] text-[#81768d] uppercase sm:block">
          Interactive preview
        </span>
      </div>

      <div className="studio-canvas">
        <div className="source-panel">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="studio-kicker">01 · Source</span>
              <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#1c1523]">
                Choose a recording
              </h3>
            </div>
            <div
              className="flex rounded-full border border-violet-200/80 bg-white/80 p-1"
              role="tablist"
              aria-label="Recording type"
            >
              {(["audio", "video"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  role="tab"
                  aria-selected={source === type}
                  onClick={() => setSource(type)}
                  className={cn(
                    "flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[0.7rem] font-semibold capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600",
                    source === type
                      ? "bg-[#24192d] text-white"
                      : "text-[#74687f] hover:text-[#24192d]",
                  )}
                >
                  {type === "audio" ? (
                    <AudioLines className="size-3" aria-hidden="true" />
                  ) : (
                    <Film className="size-3" aria-hidden="true" />
                  )}
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="recording-card">
            <div className="recording-icon">
              {source === "audio" ? (
                <AudioLines className="size-5" aria-hidden="true" />
              ) : (
                <Film className="size-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#24192d]">
                {source === "audio"
                  ? "morning-voice-note.m4a"
                  : "creator-workshop.mp4"}
              </p>
              <p className="mt-0.5 text-xs text-[#84778f]">
                {source === "audio" ? "08:42 · 12.8 MB" : "14:08 · 84.2 MB"}
              </p>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[0.62rem] font-bold tracking-[0.08em] text-emerald-700 uppercase">
              Ready
            </span>
          </div>

          <div className="waveform" aria-hidden="true">
            {waveform.map((height, index) => (
              <span
                key={`${height}-${index}`}
                className="waveform-bar"
                style={{
                  height: `${height}%`,
                  animationDelay: `${index * -70}ms`,
                }}
              />
            ))}
          </div>

          <div
            className={cn(
              "transcript-card",
              phase >= 2 && "transcript-card-active",
            )}
          >
            <div className="mb-2 flex items-center gap-2 text-[0.67rem] font-bold tracking-[0.12em] text-violet-700 uppercase">
              <span className="size-1.5 animate-pulse rounded-full bg-violet-500" />
              Live transcript
            </div>
            <p>
              “The best ideas rarely arrive as finished sentences. They start as
              a thought you can’t stop talking about…”
            </p>
          </div>
        </div>

        <div className="studio-transfer" aria-hidden="true">
          <div className={cn("transfer-orb", phase > 0 && "transfer-orb-active")}>
            <WandSparkles className="size-4" />
          </div>
          <span className="transfer-line" />
          <ArrowRight className="size-4 text-violet-500" />
        </div>

        <div className="article-panel">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="studio-kicker">02 · Draft</span>
              <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#1c1523]">
                Your story, shaped
              </h3>
            </div>
            <span
              className={cn(
                "draft-status",
                phase === 4 && "draft-status-ready",
              )}
            >
              {phase === 4 ? (
                <Check className="size-3" aria-hidden="true" />
              ) : (
                <span className="size-1.5 animate-pulse rounded-full bg-current" />
              )}
              {phase === 4 ? "Ready" : phase < 3 ? "Listening" : "Writing"}
            </span>
          </div>

          <article
            className={cn("article-sheet", phase >= 3 && "article-sheet-active")}
            aria-hidden="true"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[0.62rem] font-bold tracking-[0.1em] text-violet-700 uppercase">
                Creativity
              </span>
              <FileText className="size-4 text-[#a093aa]" />
            </div>
            <h4>The unfinished idea is the one worth sharing</h4>
            <p className="article-lead">
              Great stories do not begin perfectly. They begin out loud.
            </p>
            <div className="article-rule" />
            <p>
              A passing voice note can hold the seed of an essay, a lesson, or a
              point of view only you can share.
            </p>
            <p>
              SpeakEasy keeps your voice intact while giving every thought a
              clear, readable shape.
            </p>
          </article>
        </div>
      </div>

      <div className="studio-progress">
        <div className="studio-progress-track" aria-hidden="true">
          <span style={{ width: `${phase * 25}%` }} />
        </div>
        <div className="grid grid-cols-5 gap-1">
          {stages.map((stage, index) => (
            <button
              key={stage.label}
              type="button"
              onClick={() => setPhase(index)}
              aria-pressed={phase === index}
              className={cn(
                "stage-button",
                index <= phase && "stage-button-complete",
                index === phase && "stage-button-current",
              )}
            >
              <span className="stage-dot">
                {index < phase ? <Check className="size-2.5" /> : index + 1}
              </span>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block text-[0.66rem] font-bold text-[#302539]">
                  {stage.label}
                </span>
                <span className="mt-0.5 block truncate text-[0.58rem] text-[#8b7d96]">
                  {stage.detail}
                </span>
              </span>
            </button>
          ))}
        </div>
        <button type="button" onClick={replay} className="replay-button">
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Replay workflow
        </button>
      </div>
    </div>
  );
}
