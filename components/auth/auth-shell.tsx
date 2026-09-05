import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/landing/brand-mark";

type AuthShellProps = {
  children: React.ReactNode;
  description: string;
  eyebrow: string;
  title: string;
};

export function AuthShell({
  children,
  description,
  eyebrow,
  title,
}: AuthShellProps) {
  return (
    <main className="relative isolate grid min-h-screen overflow-hidden bg-[#fdfcff] lg:grid-cols-[0.88fr_1.12fr]">
      <div
        className="absolute inset-0 -z-20 opacity-55 [background-image:radial-gradient(#c9b4e8_0.8px,transparent_0.8px)] [background-size:19px_19px]"
        aria-hidden="true"
      />
      <div
        className="absolute -top-56 -left-48 -z-10 size-[36rem] rounded-full bg-violet-200/60 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -right-44 -bottom-64 -z-10 size-[34rem] rounded-full bg-orange-100/70 blur-3xl"
        aria-hidden="true"
      />

      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#2d2340] p-10 text-white lg:flex xl:p-14">
        <div
          className="absolute -top-28 -right-28 size-80 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden="true"
        />
        <Link
          href="/"
          aria-label="SpeakEasy home"
          className="relative z-10 w-fit rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
        >
          <BrandMark wordmarkClassName="text-white" />
        </Link>

        <div className="relative z-10 max-w-lg py-16">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[0.68rem] font-bold tracking-[0.16em] text-violet-200 uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {eyebrow}
          </span>
          <h1 className="text-5xl leading-[1.02] font-semibold tracking-[-0.06em] xl:text-6xl">
            {title}
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-[#cec3d8]">
            {description}
          </p>
        </div>

        <p className="relative z-10 flex items-center gap-2 text-sm text-[#bdb0c8]">
          <ShieldCheck className="size-4 text-violet-300" aria-hidden="true" />
          Your recordings and drafts stay in your workspace.
        </p>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <Link
            href="/"
            aria-label="SpeakEasy home"
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 lg:hidden"
          >
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#675e72] transition-colors hover:bg-white hover:text-[#24192d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </section>
    </main>
  );
}
