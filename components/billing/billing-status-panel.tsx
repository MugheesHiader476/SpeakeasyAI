"use client";

import {
  BadgeCheck,
  CircleAlert,
  Clock3,
  CreditCard,
  LoaderCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { BillingPlanKey } from "@/lib/billing/plans";
import type { BillingStatus } from "@/lib/billing/types";

type PublicSubscription = {
  reference: string;
  plan: BillingPlanKey;
  status: BillingStatus;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  lastPaymentAt: string | null;
  updatedAt: string;
};

type StatusResponse = {
  subscription?: PublicSubscription | null;
  hasAccess?: boolean;
  error?: string;
};

const terminalStatuses: BillingStatus[] = [
  "active",
  "past_due",
  "unpaid",
  "paused",
  "canceled",
  "ended",
  "checkout_failed",
];

function readableStatus(status: BillingStatus): string {
  return status.replaceAll("_", " ");
}

export function BillingStatusPanel({ reference }: { reference?: string }) {
  const [subscription, setSubscription] =
    useState<PublicSubscription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  const endpoint = useMemo(() => {
    const params = new URLSearchParams();
    if (reference) params.set("reference", reference);
    const query = params.toString();
    return `/api/billing/safepay/status${query ? `?${query}` : ""}`;
  }, [reference]);

  useEffect(() => {
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function loadStatus() {
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = (await response.json().catch(() => ({}))) as StatusResponse;

        if (!response.ok) {
          throw new Error(data.error ?? "Billing status is unavailable.");
        }

        if (isCancelled) return;

        setSubscription(data.subscription ?? null);
        setHasAccess(Boolean(data.hasAccess));
        setError(null);
        setIsLoading(false);

        if (
          !data.subscription ||
          !terminalStatuses.includes(data.subscription.status) ||
          (data.subscription.status === "active" && !data.hasAccess)
        ) {
          timer = setTimeout(loadStatus, 2500);
        }
      } catch (statusError) {
        if (isCancelled) return;

        setError(
          statusError instanceof Error
            ? statusError.message
            : "Billing status is unavailable.",
        );
        setIsLoading(false);
        timer = setTimeout(loadStatus, 5000);
      }
    }

    void loadStatus();

    return () => {
      isCancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [endpoint]);

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-[#f4effb] p-5 text-[#5f4b73]">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        Checking your verified Safepay status…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm leading-6 text-rose-800">
        <p className="flex items-center gap-2 font-bold">
          <CircleAlert aria-hidden="true" className="size-4" />
          We are still checking Safepay
        </p>
        <p className="mt-1">{error} This page will retry automatically.</p>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="rounded-2xl border border-[#ded4e7] bg-[#f8f5fb] p-5 text-sm leading-6 text-[#5f5368]">
        <p className="flex items-center gap-2 font-bold text-[#34273f]">
          <CreditCard aria-hidden="true" className="size-4" />
          No plan selected yet
        </p>
        <p className="mt-1">
          Choose Basic or Pro from the pricing section when you are ready. No
          payment is currently waiting for confirmation.
        </p>
      </div>
    );
  }

  if (subscription.status === "pending") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        <p className="flex items-center gap-2 font-bold">
          <Clock3 aria-hidden="true" className="size-4" />
          Payment confirmation is on its way
        </p>
        <p className="mt-1">
          Safepay redirects quickly; access starts only after its signed webhook
          confirms the first subscription payment.
        </p>
      </div>
    );
  }

  if (subscription.status === "active" && hasAccess) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm leading-6 text-emerald-900">
        <p className="flex items-center gap-2 font-bold">
          <BadgeCheck aria-hidden="true" className="size-4" />
          {subscription.plan === "basic" ? "Basic" : "Pro"} is active
        </p>
        <p className="mt-1">
          Safepay verified your payment. Your paid SpeakEasy access is ready.
        </p>
      </div>
    );
  }

  if (subscription.status === "active") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        <p className="flex items-center gap-2 font-bold">
          <Clock3 aria-hidden="true" className="size-4" />
          Verifying the paid-through period
        </p>
        <p className="mt-1">
          Safepay reported an active subscription, but access remains closed
          until its signed payment event includes a valid billing period.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#ded4e7] bg-[#f8f5fb] p-5 text-sm leading-6 text-[#5f5368]">
      <p className="font-bold text-[#34273f] capitalize">
        Subscription {readableStatus(subscription.status)}
      </p>
      <p className="mt-1">
        Open billing to review the latest verified status or choose what to do
        next.
      </p>
    </div>
  );
}
