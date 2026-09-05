import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Check,
  CirclePlay,
  FileText,
  Film,
  MessageSquareText,
  Mic2,
  Sparkles,
} from "lucide-react";

import { LandingSections } from "@/components/landing/landing-sections";
import { SiteHeader } from "@/components/landing/site-header";
import { TransformationDemo } from "@/components/landing/transformation-demo";

const sourceTypes = [
  { label: "Voice notes", icon: Mic2 },
  { label: "Podcasts", icon: AudioLines },
  { label: "Interviews", icon: MessageSquareText },
  { label: "Video essays", icon: Film },
  { label: "Workshops", icon: CirclePlay },
  { label: "Rough ideas", icon: Sparkles },
] as const;

export default function Home() {
  return (
    <div className="landing-page">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <main id="main-content">
        <section className="hero-section" aria-labelledby="hero-heading">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-orb hero-orb-one" aria-hidden="true" />
          <div className="hero-orb hero-orb-two" aria-hidden="true" />

          <div className="page-shell relative z-10">
            <div className="hero-copy">
              <div className="hero-eyebrow hero-enter hero-enter-1">
                <span className="hero-eyebrow-icon">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
                AI publishing studio for spoken ideas
              </div>

              <h1
                id="hero-heading"
                className="hero-title hero-enter hero-enter-2"
              >
                Turn what you say into
                <span className="hero-title-accent">
                  something worth reading.
                  <svg
                    viewBox="0 0 470 18"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M3 12C98 3 217 5 301 9c61 3 111 0 165-5" />
                  </svg>
                </span>
              </h1>

              <p className="hero-description hero-enter hero-enter-3">
                Upload a video or voice note. SpeakEasy finds the story in your
                words and shapes a polished, structured blog post—without losing
                the way you sound.
              </p>

              <div className="hero-actions hero-enter hero-enter-4">
                <a href="/studio" className="primary-cta magnetic-button">
                  Turn a recording into a post
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <a href="#how-it-works" className="secondary-cta">
                  <CirclePlay className="size-4" aria-hidden="true" />
                  Discover how it works
                </a>
              </div>

              <div className="hero-assurances hero-enter hero-enter-5">
                {[
                  "Audio or video",
                  "Your voice, preserved",
                  "A ready-to-edit draft",
                ].map((item) => (
                  <span key={item}>
                    <span className="assurance-check">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div id="demo" className="demo-wrap hero-enter hero-enter-5">
              <div
                className="demo-floating-card demo-floating-left"
                aria-hidden="true"
              >
                <span className="flex size-8 items-center justify-center rounded-xl bg-[#fff3c7] text-amber-700">
                  <AudioLines className="size-4" />
                </span>
                <span>
                  <strong>Voice captured</strong>
                  <small>Every pause and idea</small>
                </span>
              </div>
              <div
                className="demo-floating-card demo-floating-right"
                aria-hidden="true"
              >
                <span className="flex size-8 items-center justify-center rounded-xl bg-[#dff7e8] text-emerald-700">
                  <FileText className="size-4" />
                </span>
                <span>
                  <strong>Draft complete</strong>
                  <small>Structured and editable</small>
                </span>
              </div>

              <TransformationDemo />

              <a href="#how-it-works" className="demo-scroll-cue">
                Explore the workflow
                <ArrowDown className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section
          className="source-ribbon"
          aria-label="Works with the way you create"
        >
          <p className="source-ribbon-label">
            Start with whatever you already make
          </p>
          <div className="source-marquee-mask">
            <div className="source-marquee">
              {[...sourceTypes, ...sourceTypes].map((item, index) => {
                const Icon = item.icon;
                const isDuplicate = index >= sourceTypes.length;

                return (
                  <span key={`${item.label}-${index}`} aria-hidden={isDuplicate}>
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        <LandingSections />
      </main>
    </div>
  );
}
