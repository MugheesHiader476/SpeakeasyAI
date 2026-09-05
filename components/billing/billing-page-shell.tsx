import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/landing/brand-mark";

export function BillingPageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fbf8f4] px-5 py-8 text-[#2d2435] sm:px-8 sm:py-12">
      <div
        aria-hidden="true"
        className="absolute -top-48 -left-32 size-[28rem] rounded-full bg-[#e7d7ff]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-40 -bottom-52 size-[32rem] rounded-full bg-[#f7d9c7]/60 blur-3xl"
      />

      <div className="relative mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <Link
            aria-label="SpeakEasy home"
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7041c0]"
            href="/"
          >
            <BrandMark />
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#dfd3e8] bg-white/80 px-3 py-1.5 text-xs font-bold text-[#66566f] shadow-sm backdrop-blur">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-[#7041c0]" />
            Secured by Safepay
          </span>
        </div>

        <section className="mt-16 rounded-[2rem] border border-[#dfd5e7] bg-white/90 p-6 shadow-[0_30px_100px_rgba(63,42,83,0.12)] backdrop-blur sm:p-10">
          <p className="text-xs font-bold tracking-[0.18em] text-[#7650b7] uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-4xl leading-[1.04] font-semibold tracking-[-0.055em] text-[#291f32] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-[#716676]">
            {description}
          </p>
          <div className="mt-8">{children}</div>
        </section>
      </div>
    </main>
  );
}
