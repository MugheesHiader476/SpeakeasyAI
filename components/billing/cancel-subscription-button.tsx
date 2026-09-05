"use client";

import { LoaderCircle, XCircle } from "lucide-react";
import { useState } from "react";

export function CancelSubscriptionButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function cancelSubscription() {
    const confirmed = window.confirm(
      "Cancel this Safepay subscription now? Future recurring charges will stop.",
    );

    if (!confirmed) return;

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/billing/safepay/cancel", {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Cancellation could not be requested.");
      }

      setMessage("Cancellation requested. Safepay will confirm it shortly.");
    } catch (cancelError) {
      setMessage(
        cancelError instanceof Error
          ? cancelError.message
          : "Cancellation could not be requested.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <button
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-rose-200 bg-white px-5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
        disabled={isLoading}
        onClick={cancelSubscription}
        type="button"
      >
        {isLoading ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <XCircle aria-hidden="true" className="size-4" />
        )}
        {isLoading ? "Requesting…" : "Cancel subscription"}
      </button>
      <p aria-live="polite" className="mt-3 text-sm text-[#6f6377]">
        {message}
      </p>
    </div>
  );
}
