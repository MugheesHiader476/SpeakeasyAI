import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/landing/brand-mark";
import { VideoToBlogStudio } from "@/components/video-to-blog/video-to-blog-studio";

export default async function StudioPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/studio");

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fbf8f4] px-5 py-8 text-[#2d2435] sm:px-8 sm:py-12">
      <div aria-hidden="true" className="absolute -top-48 -left-32 size-[28rem] rounded-full bg-[#e7d7ff]/70 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-40 top-72 size-[32rem] rounded-full bg-[#f7d9c7]/60 blur-3xl" />

      <div className="relative mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <Link aria-label="SpeakEasy home" className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0]" href="/">
            <BrandMark />
          </Link>
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#dfd3e8] bg-white/80 px-4 text-sm font-bold text-[#66566f] shadow-sm backdrop-blur hover:bg-white" href="/">
            <ArrowLeft aria-hidden="true" className="size-4" /> Back home
          </Link>
        </div>

        <header className="mx-auto mt-14 max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#d9cdf0] bg-white/80 px-3 py-1.5 text-xs font-bold tracking-[0.15em] text-[#6d3fc0] uppercase shadow-sm">
            <Sparkles className="size-3.5" /> AI publishing studio
          </p>
          <h1 className="mt-5 text-4xl leading-[1.03] font-semibold tracking-[-0.055em] text-[#291f32] sm:text-6xl">
            Turn your recording into a polished blog.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#716676] sm:text-lg">
            Upload audio or video. SpeakEasy transcribes your words, finds the structure, and writes an article grounded in what you actually said.
          </p>
        </header>

        <section className="mt-10 rounded-[2rem] border border-[#dfd5e7] bg-white/90 p-5 shadow-[0_30px_100px_rgba(63,42,83,0.12)] backdrop-blur sm:p-8">
          <VideoToBlogStudio />
        </section>
      </div>
    </main>
  );
}
