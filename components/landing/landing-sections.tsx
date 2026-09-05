import {
  ArrowRight,
  AudioLines,
  BadgeCheck,
  Check,
  ChevronDown,
  CloudUpload,
  FileAudio,
  FileText,
  FolderOpen,
  Gauge,
  Headphones,
  Layers3,
  LockKeyhole,
  MessageSquareQuote,
  Mic2,
  PenLine,
  Search,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import Link from "next/link";

import { PlanCheckoutButton } from "@/components/billing/plan-checkout-button";

const valuePoints = [
  {
    icon: FileAudio,
    title: "Start with what you already said",
    description: "Bring a video, voice note, or recorded conversation.",
  },
  {
    icon: Zap,
    title: "Move from recording to draft",
    description: "Let AI handle the transcription and first structure.",
  },
  {
    icon: PenLine,
    title: "Finish with a post worth reading",
    description: "Review, refine, and publish with your point of view intact.",
  },
];

const workflow = [
  {
    icon: CloudUpload,
    step: "01",
    title: "Drop in your recording",
    description:
      "Upload the video or audio that already contains your best thinking.",
    visual: "upload",
  },
  {
    icon: AudioLines,
    step: "02",
    title: "SpeakEasy finds the story",
    description:
      "Your recording becomes a transcript, then a clear narrative with a beginning, middle, and end.",
    visual: "transcript",
  },
  {
    icon: FileText,
    step: "03",
    title: "Polish your finished draft",
    description:
      "Review a structured blog post, make it yours, and move it into your publishing flow.",
    visual: "draft",
  },
];

const basicFeatures = [
  "The complete recording-to-draft workflow",
  "Video and voice uploads",
  "AI transcription and blog generation",
  "A personal library for your posts",
];

const proFeatures = [
  "Everything in Basic",
  "More room for frequent publishing",
  "Support for longer-form recordings",
  "Priority processing for a faster workflow",
];

const faqs = [
  {
    question: "What can I turn into a blog post?",
    answer:
      "SpeakEasy is designed for recorded video and voice. Use a solo recording, an interview, a lesson, a meeting recap, or any clip where the ideas are already there and the writing is not.",
  },
  {
    question: "Will the draft still sound like me?",
    answer:
      "The draft starts with your own words, examples, and point of view. SpeakEasy organizes that material into a readable structure, and you stay in control of the final review before anything is published.",
  },
  {
    question: "What is the difference between Basic and Pro?",
    answer:
      "Both plans include the core recording-to-blog workflow. Basic is shaped for an occasional publishing rhythm, while Pro gives frequent creators more capacity and priority processing. Exact allowances are shown when you choose a plan.",
  },
  {
    question: "Does SpeakEasy publish the post for me?",
    answer:
      "SpeakEasy prepares the finished draft and keeps it in your post library. You can review it, make any final edits, and then move it into the publishing workflow you already use.",
  },
  {
    question: "Are my recordings and drafts public?",
    answer:
      "No. Your source files and generated drafts belong in your private workspace. You decide what leaves that workspace and what is ready to share.",
  },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d9cdf0] bg-white/70 px-3 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-[#6d3fc0] uppercase shadow-[0_8px_24px_rgba(87,56,140,0.08)] backdrop-blur">
      <Sparkles aria-hidden="true" className="size-3.5" />
      {children}
    </p>
  );
}

function WorkflowVisual({ type }: { type: string }) {
  if (type === "upload") {
    return (
      <div
        aria-hidden="true"
        className="mt-8 flex h-32 items-center justify-center rounded-[1.4rem] border border-dashed border-[#b9a3df] bg-[#f8f4ff]"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-[0_14px_30px_rgba(75,46,125,0.12)]">
          <div className="grid size-9 place-items-center rounded-xl bg-[#eee5ff] text-[#7244c6]">
            <Mic2 className="size-4" />
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 w-24 rounded-full bg-[#3d304d]" />
            <div className="h-1.5 w-16 rounded-full bg-[#d8cdea]" />
          </div>
        </div>
      </div>
    );
  }

  if (type === "transcript") {
    return (
      <div
        aria-hidden="true"
        className="mt-8 flex h-32 items-center justify-center overflow-hidden rounded-[1.4rem] bg-[#2d2340] p-5"
      >
        <div className="flex h-full w-full items-end justify-center gap-1.5">
          {[30, 56, 38, 76, 48, 88, 62, 42, 72, 52, 30, 58, 36].map(
            (height, index) => (
              <span
                key={`${height}-${index}`}
                className="w-1.5 rounded-full bg-gradient-to-t from-[#a778ff] to-[#f3c6ac] transition-transform duration-300 group-hover:scale-y-110"
                style={{ height: `${height}%` }}
              />
            ),
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="mt-8 h-32 overflow-hidden rounded-[1.4rem] border border-[#e7dfef] bg-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="h-2.5 w-24 rounded-full bg-[#40334e]" />
        <BadgeCheck className="size-4 text-[#7041c0]" />
      </div>
      <div className="space-y-2">
        <div className="h-1.5 w-full rounded-full bg-[#ded4e8]" />
        <div className="h-1.5 w-[88%] rounded-full bg-[#e8e1ee]" />
        <div className="h-1.5 w-[94%] rounded-full bg-[#e8e1ee]" />
        <div className="h-1.5 w-[62%] rounded-full bg-[#e8e1ee]" />
      </div>
    </div>
  );
}

export function LandingSections() {
  return (
    <div id="landing-content" className="overflow-hidden bg-[#fbf8f4] text-[#2d2435]">
      <section
        aria-label="Why creators use SpeakEasy"
        className="border-y border-[#e7dfeb] bg-white"
      >
        <div className="mx-auto grid w-full max-w-7xl divide-y divide-[#e7dfeb] px-5 sm:px-8 lg:grid-cols-3 lg:divide-x lg:divide-y-0 lg:px-10">
          {valuePoints.map((point) => {
            const Icon = point.icon;

            return (
              <div
                key={point.title}
                className="group flex gap-4 py-7 lg:px-8 lg:first:pl-0 lg:last:pr-0"
              >
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f0e8ff] text-[#7041c0] transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <h2 className="font-semibold tracking-[-0.02em] text-[#30263a]">
                    {point.title}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-[#6d6374]">
                    {point.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="workflow-heading"
        className="scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28 lg:px-10 lg:py-36"
      >
        <div className="mx-auto max-w-7xl" data-reveal>
          <div className="grid items-end gap-8 lg:grid-cols-[1fr_0.72fr]">
            <div>
              <SectionLabel>How it works</SectionLabel>
              <h2
                id="workflow-heading"
                className="max-w-3xl text-4xl leading-[1.02] font-semibold tracking-[-0.055em] text-[#291f32] sm:text-5xl lg:text-6xl"
              >
                Your ideas already exist.
                <span className="block font-serif font-normal text-[#7650b7] italic">
                  We help them travel.
                </span>
              </h2>
            </div>
            <p className="max-w-xl text-base leading-7 text-[#716676] sm:text-lg sm:leading-8 lg:justify-self-end">
              Skip the blank page. SpeakEasy turns the natural way you explain an
              idea into a structured draft you can confidently make your own.
            </p>
          </div>

          <div className="relative mt-14 lg:mt-20">
            <div
              aria-hidden="true"
              className="absolute top-12 right-[17%] left-[17%] hidden h-px bg-gradient-to-r from-transparent via-[#bba9d4] to-transparent lg:block"
            />
            <ol className="grid gap-5 lg:grid-cols-3">
              {workflow.map((item) => {
                const Icon = item.icon;

                return (
                  <li
                    key={item.step}
                    className="group relative rounded-[2rem] border border-[#ded4e7] bg-white/75 p-6 shadow-[0_22px_70px_rgba(58,38,80,0.07)] backdrop-blur transition duration-500 hover:-translate-y-2 hover:border-[#c8b4e3] hover:bg-white hover:shadow-[0_30px_80px_rgba(58,38,80,0.12)] sm:p-8"
                  >
                    <div className="flex items-center justify-between">
                      <div className="grid size-12 place-items-center rounded-2xl bg-[#2f2540] text-white shadow-[0_10px_25px_rgba(47,37,64,0.22)] transition duration-300 group-hover:rotate-3 group-hover:bg-[#7041c0]">
                        <Icon aria-hidden="true" className="size-5" />
                      </div>
                      <span className="font-mono text-xs font-bold tracking-[0.18em] text-[#927ca8]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-8 text-2xl font-semibold tracking-[-0.035em] text-[#2c2235]">
                      {item.title}
                    </h3>
                    <p className="mt-3 leading-7 text-[#716676]">
                      {item.description}
                    </p>
                    <WorkflowVisual type={item.visual} />
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-heading"
        className="scroll-mt-24 bg-[#2d2340] px-5 py-24 text-white sm:px-8 sm:py-28 lg:px-10 lg:py-36"
      >
        <div className="mx-auto max-w-7xl" data-reveal>
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="mb-5 text-xs font-bold tracking-[0.2em] text-[#c5a9f7] uppercase">
                Built for the way ideas happen
              </p>
              <h2
                id="features-heading"
                className="max-w-3xl text-4xl leading-[1.04] font-semibold tracking-[-0.055em] sm:text-5xl lg:text-6xl"
              >
                Less wrestling with words.
                <span className="block font-serif font-normal text-[#f3c8ad] italic">
                  More publishing them.
                </span>
              </h2>
            </div>
            <p className="max-w-2xl text-base leading-7 text-[#cbc2d5] sm:text-lg sm:leading-8 lg:justify-self-end">
              One focused flow carries your content from raw recording to a clear,
              useful article—without stripping away the human thought behind it.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-2 lg:mt-20 lg:grid-cols-12">
            <article className="group relative min-h-[28rem] overflow-hidden rounded-[2rem] border border-white/10 bg-[#3a2d50] p-7 shadow-[0_30px_90px_rgba(13,8,23,0.2)] transition duration-500 hover:border-[#a980e8]/50 lg:col-span-7 lg:p-9">
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-24 size-72 rounded-full bg-[#8156c9]/30 blur-3xl transition duration-700 group-hover:scale-125"
              />
              <div className="relative z-10 max-w-md">
                <div className="mb-7 grid size-12 place-items-center rounded-2xl bg-[#f1c7ad] text-[#352541]">
                  <MessageSquareQuote className="size-5" />
                </div>
                <h3 className="text-3xl font-semibold tracking-[-0.04em]">
                  Your raw thinking, shaped into a real narrative
                </h3>
                <p className="mt-4 leading-7 text-[#cfc5d8]">
                  Keep the examples, nuance, and natural turns of phrase that make
                  an idea yours—then give them a structure readers can follow.
                </p>
              </div>
              <div
                aria-hidden="true"
                className="absolute right-7 bottom-7 left-7 rounded-[1.5rem] border border-white/10 bg-[#271e37]/80 p-5 shadow-2xl backdrop-blur sm:left-auto sm:w-[55%]"
              >
                <div className="mb-4 flex items-center gap-2 text-xs font-medium text-[#c6a8f5]">
                  <AudioLines className="size-4" /> Source transcript
                </div>
                <div className="space-y-2.5">
                  <div className="h-2 w-full rounded-full bg-white/25" />
                  <div className="h-2 w-[86%] rounded-full bg-white/15" />
                  <div className="h-2 w-[92%] rounded-full bg-white/15" />
                  <div className="h-2 w-[58%] rounded-full bg-[#f1c7ad]/60" />
                </div>
              </div>
            </article>

            <article className="group relative min-h-[28rem] overflow-hidden rounded-[2rem] bg-[#eee3ff] p-7 text-[#2d2340] transition duration-500 hover:-translate-y-1 lg:col-span-5 lg:p-9">
              <div className="relative z-10">
                <div className="mb-7 grid size-12 place-items-center rounded-2xl bg-white text-[#7041c0] shadow-[0_14px_34px_rgba(89,55,145,0.12)]">
                  <FileText className="size-5" />
                </div>
                <h3 className="text-3xl font-semibold tracking-[-0.04em]">
                  A draft that already feels organized
                </h3>
                <p className="mt-4 leading-7 text-[#685b73]">
                  Headings, pacing, and readable sections arrive together, giving
                  you a thoughtful first draft instead of a wall of transcript.
                </p>
              </div>
              <div
                aria-hidden="true"
                className="absolute right-7 bottom-0 left-7 translate-y-8 rounded-t-[1.5rem] border border-[#d4c3ea] bg-white p-6 shadow-[0_24px_60px_rgba(75,45,121,0.16)] transition duration-500 group-hover:translate-y-5"
              >
                <span className="mb-4 block h-2 w-20 rounded-full bg-[#a47ce0]" />
                <span className="mb-3 block h-4 w-[72%] rounded-full bg-[#33283f]" />
                <div className="space-y-2">
                  <span className="block h-1.5 w-full rounded-full bg-[#ded4e8]" />
                  <span className="block h-1.5 w-[91%] rounded-full bg-[#e6deec]" />
                  <span className="block h-1.5 w-[78%] rounded-full bg-[#e6deec]" />
                </div>
              </div>
            </article>

            {[
              {
                icon: Search,
                title: "Ready to be discovered",
                copy: "Clear titles, scannable sections, and a reader-friendly structure give every post a strong foundation.",
              },
              {
                icon: FolderOpen,
                title: "Everything in one place",
                copy: "Keep generated posts together, so a useful idea never disappears into a folder of old recordings.",
              },
              {
                icon: LockKeyhole,
                title: "Private until you are ready",
                copy: "Your source material and drafts stay in your workspace while you decide what is ready to share.",
              },
            ].map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="group rounded-[1.75rem] border border-white/10 bg-white/[0.055] p-7 transition duration-500 hover:-translate-y-1 hover:border-[#9c75df]/50 hover:bg-white/[0.08] lg:col-span-4 lg:p-8"
                >
                  <div className="mb-8 grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/10 text-[#d2b8ff] transition duration-300 group-hover:rotate-3 group-hover:bg-[#7650b7] group-hover:text-white">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-[-0.025em]">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-[#beb4c8]">
                    {feature.copy}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="pricing"
        aria-labelledby="pricing-heading"
        className="scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28 lg:px-10 lg:py-36"
      >
        <div className="mx-auto max-w-6xl" data-reveal>
          <div className="mx-auto max-w-3xl text-center">
            <SectionLabel>Plans</SectionLabel>
            <h2
              id="pricing-heading"
              className="text-4xl leading-[1.04] font-semibold tracking-[-0.055em] text-[#291f32] sm:text-5xl lg:text-6xl"
            >
              Choose the rhythm that
              <span className="block font-serif font-normal text-[#7650b7] italic">
                matches your publishing.
              </span>
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[#716676] sm:text-lg">
              Start with the complete creation flow. Move up when you have more
              recordings, more stories, and more to publish.
            </p>
          </div>

          <div className="mt-14 grid items-stretch gap-5 lg:mt-20 lg:grid-cols-2">
            <article className="flex flex-col rounded-[2rem] border border-[#ddd2e5] bg-white p-7 shadow-[0_22px_70px_rgba(58,38,80,0.07)] sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] text-[#83679c] uppercase">
                    Build your habit
                  </p>
                  <h3 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-[#2e2437]">
                    Basic
                  </h3>
                </div>
                <div className="grid size-12 place-items-center rounded-2xl bg-[#f1e9fa] text-[#7041c0]">
                  <Headphones aria-hidden="true" className="size-5" />
                </div>
              </div>
              <p className="mt-6 max-w-md leading-7 text-[#716676]">
                For turning the recordings you already make into a steady stream of
                polished posts.
              </p>
              <ul className="mt-8 space-y-4 border-t border-[#e7dfeb] pt-8">
                {basicFeatures.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#eee5ff] text-[#7041c0]">
                      <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <PlanCheckoutButton
                plan="basic"
                label="Choose Basic with Safepay"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#352940] px-6 text-sm font-bold text-[#352940] transition duration-300 hover:-translate-y-0.5 hover:bg-[#352940] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0]"
              />
            </article>

            <article className="relative flex flex-col overflow-hidden rounded-[2rem] bg-[#6f45b5] p-7 text-white shadow-[0_30px_90px_rgba(83,48,138,0.25)] sm:p-9">
              <div
                aria-hidden="true"
                className="absolute -top-24 -right-20 size-72 rounded-full bg-[#b99af0]/35 blur-3xl"
              />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] text-[#e4d5ff] uppercase">
                    Publish more often
                  </p>
                  <h3 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">
                    Pro
                  </h3>
                </div>
                <div className="grid size-12 place-items-center rounded-2xl bg-white/15 text-[#f5d0b8] ring-1 ring-white/15">
                  <Gauge aria-hidden="true" className="size-5" />
                </div>
              </div>
              <p className="relative mt-6 max-w-md leading-7 text-[#eee6fa]">
                For creators and teams with a fuller content calendar and more ideas
                waiting to become articles.
              </p>
              <ul className="relative mt-8 space-y-4 border-t border-white/20 pt-8">
                {proFeatures.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15 text-[#f7d4be]">
                      <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <PlanCheckoutButton
                plan="pro"
                label="Choose Pro with Safepay"
                className="relative inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#5e359f] shadow-[0_14px_30px_rgba(45,27,72,0.18)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#fbf6ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              />
            </article>
          </div>
        </div>
      </section>

      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="scroll-mt-24 border-y border-[#e5dce9] bg-white px-5 py-24 sm:px-8 sm:py-28 lg:px-10 lg:py-36"
      >
        <div
          className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20"
          data-reveal
        >
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionLabel>Questions, answered</SectionLabel>
            <h2
              id="faq-heading"
              className="max-w-xl text-4xl leading-[1.04] font-semibold tracking-[-0.055em] text-[#291f32] sm:text-5xl"
            >
              A little clarity before
              <span className="block font-serif font-normal text-[#7650b7] italic">
                you press record.
              </span>
            </h2>
            <p className="mt-6 max-w-md leading-7 text-[#716676]">
              The short version: bring your ideas in the format that feels natural.
              SpeakEasy helps with the part that usually slows you down.
            </p>
          </div>

          <div className="divide-y divide-[#e5dce9] border-y border-[#e5dce9]">
            {faqs.map((faq, index) => (
              <details key={faq.question} className="group py-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-xl px-1 py-6 text-left font-semibold tracking-[-0.02em] text-[#32273b] transition hover:text-[#7041c0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0] [&::-webkit-details-marker]:hidden sm:text-lg">
                  <span className="flex gap-4">
                    <span className="mt-0.5 hidden font-mono text-xs font-bold tracking-[0.12em] text-[#a18caf] sm:block">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {faq.question}
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f2ebfa] text-[#7041c0] transition duration-300 group-open:rotate-180 group-open:bg-[#7041c0] group-open:text-white">
                    <ChevronDown aria-hidden="true" className="size-4" />
                  </span>
                </summary>
                <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 group-open:grid-rows-[1fr]">
                  <div className="overflow-hidden">
                    <p className="max-w-2xl px-1 pb-7 leading-7 text-[#716676] sm:pl-10">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        id="get-started"
        aria-labelledby="cta-heading"
        className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28"
      >
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] bg-[#2d2340] px-6 py-16 text-center text-white shadow-[0_35px_100px_rgba(54,34,78,0.2)] sm:px-10 sm:py-20 lg:px-16 lg:py-24">
          <div
            aria-hidden="true"
            className="absolute -top-32 -left-24 size-80 rounded-full bg-[#8456ca]/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -right-20 -bottom-40 size-96 rounded-full bg-[#f1bf9f]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute top-8 right-8 hidden items-end gap-1 opacity-40 md:flex"
          >
            {[16, 28, 20, 38, 24, 46, 31, 19, 34, 22].map((height, index) => (
              <span
                key={`${height}-${index}`}
                className="w-1 rounded-full bg-[#d8bdff]"
                style={{ height }}
              />
            ))}
          </div>

          <div className="relative mx-auto max-w-4xl">
            <div className="mx-auto mb-8 grid size-14 place-items-center rounded-2xl bg-white/10 text-[#f3c8ad] ring-1 ring-white/15">
              <WandSparkles aria-hidden="true" className="size-6" />
            </div>
            <h2
              id="cta-heading"
              className="text-4xl leading-[1.02] font-semibold tracking-[-0.06em] sm:text-5xl lg:text-7xl"
            >
              Your next post might already be
              <span className="block font-serif font-normal text-[#d4b7ff] italic">
                sitting in your camera roll.
              </span>
            </h2>
            <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-[#cfc5d8] sm:text-lg sm:leading-8">
              Bring the recording. Leave with a draft that is clear, useful, and
              recognizably yours.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href="#pricing"
                className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-[#4e2d82] shadow-[0_16px_35px_rgba(17,10,28,0.25)] transition duration-300 hover:-translate-y-1 hover:bg-[#fbf5ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Find your plan
                <ArrowRight aria-hidden="true" className="size-4" />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/20 bg-white/5 px-7 text-sm font-bold text-white transition duration-300 hover:-translate-y-1 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                See how it works
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="px-5 pb-10 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl border-t border-[#ded5e2] pt-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <Link
              href="/"
              aria-label="SpeakEasy home"
              className="inline-flex w-fit items-center gap-2.5 rounded-lg text-lg font-bold tracking-[-0.03em] text-[#34273f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0]"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-[#7041c0] text-white shadow-[0_10px_24px_rgba(112,65,192,0.2)]">
                <Mic2 aria-hidden="true" className="size-4" />
              </span>
              SpeakEasy
            </Link>

            <nav aria-label="Footer navigation">
              <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#6e6375]">
                {[
                  ["How it works", "#how-it-works"],
                  ["Features", "#features"],
                  ["Pricing", "#pricing"],
                  ["FAQ", "#faq"],
                ].map(([label, href]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="rounded-md transition hover:text-[#7041c0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0]"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-[#e8e1e8] pt-6 text-xs leading-5 text-[#8a7e8f] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} SpeakEasy. Turn speaking into publishing.</p>
            <p className="inline-flex items-center gap-1.5">
              <Layers3 aria-hidden="true" className="size-3.5" />
              Built for ideas that deserve a wider audience.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
