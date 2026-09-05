import { randomUUID } from "node:crypto";

import { auth } from "@clerk/nextjs/server";

import {
  beginBillingCancellation,
  getLatestBillingSubscription,
  getProviderManagedSubscription,
  isBillingDatabaseFailure,
  releaseBillingCancellation,
} from "@/lib/db/billing.server";
import {
  cancelSafepaySubscription,
  SafepayApiError,
} from "@/lib/safepay/client.server";
import { SafepayConfigurationError } from "@/lib/safepay/config.server";
import { isTrustedSafepayActionOrigin } from "@/lib/safepay/origin.server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let leasedReference: string | null = null;
  const operationId = randomUUID();

  try {
    if (!isTrustedSafepayActionOrigin(request)) {
      return Response.json(
        { error: "This billing request did not come from SpeakEasy." },
        { status: 403 },
      );
    }

    const subscription = await getProviderManagedSubscription(userId);

    if (!subscription?.safepaySubscriptionId) {
      const latest = await getLatestBillingSubscription(userId);

      if (latest?.status === "canceled" || latest?.status === "ended") {
        return Response.json({ accepted: true, completed: true });
      }

      return Response.json(
        { error: "No cancellable Safepay subscription was found." },
        { status: 409 },
      );
    }

    if (subscription.status === "cancel_pending") {
      return Response.json({ accepted: true }, { status: 202 });
    }

    const leased = await beginBillingCancellation(
      subscription.reference,
      userId,
      operationId,
    );

    if (!leased) {
      const current = await getProviderManagedSubscription(userId);

      if (current?.status === "cancel_pending") {
        return Response.json({ accepted: true }, { status: 202 });
      }

      return Response.json(
        { error: "This subscription can no longer be canceled." },
        { status: 409 },
      );
    }

    leasedReference = subscription.reference;
    await cancelSafepaySubscription(subscription.safepaySubscriptionId);

    return Response.json({ accepted: true }, { status: 202 });
  } catch (error) {
    if (leasedReference) {
      await releaseBillingCancellation(
        leasedReference,
        userId,
        operationId,
      ).catch((releaseError) => {
        console.error("Safepay cancellation lease could not be released", {
          error:
            releaseError instanceof Error
              ? releaseError.name
              : "UnknownError",
        });
      });
    }

    const status =
      error instanceof SafepayConfigurationError ||
      isBillingDatabaseFailure(error) ||
      (error instanceof SafepayApiError && error.isCredentialError)
        ? 503
        : 502;

    console.error("Safepay subscription cancellation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
      providerStatus:
        error instanceof SafepayApiError ? error.providerStatus : null,
      providerCode:
        error instanceof SafepayApiError ? error.providerCode : null,
    });

    return Response.json(
      { error: "We could not cancel the subscription. Please try again." },
      { status },
    );
  }
}
