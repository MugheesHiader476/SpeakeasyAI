"use client";

import { Show, SignUpButton } from "@clerk/nextjs";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { useState } from "react";

import type { BillingPlanKey } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

type PlanCheckoutButtonProps = {
  plan: BillingPlanKey;
  label: string;
  className: string;
};

type CheckoutResponse = {
  url?: unknown;
  error?: unknown;
  billingUrl?: unknown;
};

export function PlanCheckoutButton({
  plan,
  label,
  className,
}: PlanCheckoutButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billingUrl, setBillingUrl] = useState<string | null>(null);

  async function beginCheckout() {
    setIsLoading(true);
    setError(null);
    setBillingUrl(null);

    try {
      const response = await fetch("/api/billing/safepay/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await response.json().catch(() => ({}))) as CheckoutResponse;

      if (!response.ok || typeof data.url !== "string") {
        setBillingUrl(
          typeof data.billingUrl === "string" ? data.billingUrl : null,
        );
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Safepay checkout is temporarily unavailable.",
        );
      }

      window.location.assign(data.url);
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Safepay checkout is temporarily unavailable.",
      );
      setIsLoading(false);
    }
  }

  const buttonContent = (
    <>
      {isLoading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <ShieldCheck aria-hidden="true" className="size-4" />
      )}
      {isLoading ? "Opening secure checkout…" : label}
      {!isLoading ? <ArrowRight aria-hidden="true" className="size-4" /> : null}
    </>
  );

  return (
    <div className="mt-auto pt-10">
      <Show when="signed-out">
        <SignUpButton mode="modal">
          <button className={className} type="button">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Sign up to choose {plan === "basic" ? "Basic" : "Pro"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </SignUpButton>
      </Show>

      <Show when="signed-in">
        <button
          className={cn(className, "disabled:cursor-wait disabled:opacity-75")}
          disabled={isLoading}
          onClick={beginCheckout}
          type="button"
        >
          {buttonContent}
        </button>
      </Show>

      <p className="mt-3 text-center text-[0.7rem] font-medium opacity-70">
        Recurring billing secured by Safepay
      </p>

      <div aria-live="polite" className="mt-2 text-center text-xs">
        {error ? (
          <p className="text-rose-600">
            {error}{" "}
            {billingUrl ? (
              <a className="font-bold underline" href={billingUrl}>
                Manage billing
              </a>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
