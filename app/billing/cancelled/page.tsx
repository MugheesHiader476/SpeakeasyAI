import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, RefreshCcw } from "lucide-react";
import Link from "next/link";

import { BillingPageShell } from "@/components/billing/billing-page-shell";
import { abandonPendingBillingCheckout } from "@/lib/db/billing.server";

const referencePattern = /^se_[a-f0-9]{32}$/;

export default async function BillingCancelledPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ userId }, params] = await Promise.all([auth(), searchParams]);
  const reference =
    typeof params.reference === "string" &&
    referencePattern.test(params.reference)
      ? params.reference
      : null;

  if (userId && reference) {
    await abandonPendingBillingCheckout(reference, userId).catch(() => {
      // The stale-attempt cleanup in checkout remains the safe fallback.
    });
  }

  return (
    <BillingPageShell
      eyebrow="Checkout cancelled"
      title="Nothing was changed."
      description="You left Safepay before completing the subscription. Your existing SpeakEasy access remains exactly as it was, and you can restart checkout whenever you are ready."
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#6f45b5] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(83,48,138,0.2)] transition hover:bg-[#5e359f]"
          href="/#pricing"
        >
          <RefreshCcw aria-hidden="true" className="size-4" />
          Return to plans
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#d9cde3] bg-white px-5 text-sm font-bold text-[#4f4258] transition hover:bg-[#f5f0fa]"
          href="/"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back home
        </Link>
      </div>
    </BillingPageShell>
  );
}
