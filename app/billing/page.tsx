import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, CreditCard } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BillingPageShell } from "@/components/billing/billing-page-shell";
import { BillingStatusPanel } from "@/components/billing/billing-status-panel";
import { CancelSubscriptionButton } from "@/components/billing/cancel-subscription-button";
import { getLatestBillingSubscription } from "@/lib/db/billing.server";

export default async function BillingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in?redirect_url=/billing");
  }

  let subscription = null;

  try {
    subscription = await getLatestBillingSubscription(userId);
  } catch {
    // The client status panel provides a retryable, non-sensitive error state.
  }

  const canCancel = Boolean(
    subscription?.safepaySubscriptionId &&
      ["active", "past_due", "unpaid", "paused"].includes(
        subscription.status,
      ),
  );

  return (
    <BillingPageShell
      eyebrow="Your billing"
      title="A clear view of your plan."
      description="Safepay webhooks—not browser redirects—control paid access. This page always shows the latest verified subscription state stored by SpeakEasy."
    >
      <BillingStatusPanel />

      <div className="mt-8 flex flex-col gap-4 border-t border-[#e9e1ec] pt-7 sm:flex-row sm:items-center sm:justify-between">
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#d9cde3] bg-white px-5 text-sm font-bold text-[#4f4258] transition hover:bg-[#f5f0fa]"
          href="/#pricing"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to plans
        </Link>

        {canCancel ? (
          <CancelSubscriptionButton />
        ) : (
          <span className="inline-flex items-center gap-2 text-sm text-[#766a7d]">
            <CreditCard aria-hidden="true" className="size-4" />
            Plan changes begin from the pricing section.
          </span>
        )}
      </div>
    </BillingPageShell>
  );
}
