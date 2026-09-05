import { auth } from "@clerk/nextjs/server";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BillingPageShell } from "@/components/billing/billing-page-shell";
import { BillingStatusPanel } from "@/components/billing/billing-status-panel";

const referencePattern = /^se_[a-f0-9]{32}$/;

export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in?redirect_url=/billing");
  }

  const params = await searchParams;
  const reference =
    typeof params.reference === "string" &&
    referencePattern.test(params.reference)
      ? params.reference
      : undefined;

  return (
    <BillingPageShell
      eyebrow="Checkout returned"
      title="Safepay is confirming your plan."
      description="Your checkout is complete, but SpeakEasy waits for Safepay's signed server-to-server confirmation before enabling paid access. This usually takes only a moment."
    >
      <BillingStatusPanel reference={reference} />
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#6f45b5] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,48,138,0.2)] transition hover:bg-[#5e359f]"
          href="/billing"
        >
          Open billing
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d9cde3] bg-white px-5 text-sm font-bold text-[#4f4258] transition hover:bg-[#f5f0fa]"
          href="/"
        >
          Return home
        </Link>
      </div>
    </BillingPageShell>
  );
}
