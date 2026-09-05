import { randomUUID } from "node:crypto";

import { auth, currentUser } from "@clerk/nextjs/server";
import { z } from "zod";

import {
  createPendingBillingCheckout,
  getProviderManagedSubscription,
  isBillingDatabaseFailure,
  markBillingCheckoutFailed,
} from "@/lib/db/billing.server";
import {
  createSafepaySubscriptionCheckout,
  SafepayApiError,
} from "@/lib/safepay/client.server";
import {
  getSafepayPlanId,
  SafepayConfigurationError,
} from "@/lib/safepay/config.server";
import { isTrustedSafepayActionOrigin } from "@/lib/safepay/origin.server";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  plan: z.enum(["basic", "pro"]),
});

export async function POST(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json(
      { error: "Please sign in before choosing a plan." },
      { status: 401 },
    );
  }

  try {
    if (!isTrustedSafepayActionOrigin(request)) {
      return Response.json(
        { error: "This billing request did not come from SpeakEasy." },
        { status: 403 },
      );
    }
  } catch (error) {
    if (error instanceof SafepayConfigurationError) {
      return Response.json(
        { error: "Safepay billing is being configured. Please try again soon." },
        { status: 503 },
      );
    }

    throw error;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Choose a valid plan." }, { status: 400 });
  }

  try {
    const existing = await getProviderManagedSubscription(userId);

    if (existing) {
      return Response.json(
        {
          error:
            "You already have a Safepay subscription. Manage it before choosing another plan.",
          billingUrl: "/billing",
        },
        { status: 409 },
      );
    }

    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;

    if (!email) {
      return Response.json(
        { error: "Add a primary email to your account before checking out." },
        { status: 422 },
      );
    }

    const reference = `se_${randomUUID().replaceAll("-", "")}`;
    const planId = getSafepayPlanId(parsed.data.plan);

    const checkoutCreated = await createPendingBillingCheckout({
      reference,
      clerkUserId: userId,
      userEmail: email,
      plan: parsed.data.plan,
      safepayPlanId: planId,
    });

    if (!checkoutCreated) {
      return Response.json(
        {
          error:
            "A Safepay checkout is already in progress. Finish it or wait a few minutes before trying again.",
          billingUrl: "/billing",
        },
        { status: 409 },
      );
    }

    try {
      const url = await createSafepaySubscriptionCheckout({
        plan: parsed.data.plan,
        reference,
      });

      return Response.json({ url });
    } catch (error) {
      await markBillingCheckoutFailed(reference).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    if (
      error instanceof SafepayConfigurationError ||
      isBillingDatabaseFailure(error)
    ) {
      return Response.json(
        { error: "Safepay billing is being configured. Please try again soon." },
        { status: 503 },
      );
    }

    if (error instanceof SafepayApiError) {
      console.error("Safepay checkout request failed", {
        operation: error.operation,
        providerStatus: error.providerStatus,
        providerCode: error.providerCode,
      });

      return Response.json(
        {
          error: error.isCredentialError
            ? "Safepay rejected the configured credentials. Update the private API secret and restart the app."
            : "Safepay checkout is temporarily unavailable. Please try again.",
        },
        { status: error.isCredentialError ? 503 : 502 },
      );
    }

    console.error("Safepay checkout could not be created", {
      error: error instanceof Error ? error.name : "UnknownError",
    });

    return Response.json(
      { error: "We could not open Safepay checkout. Please try again." },
      { status: 502 },
    );
  }
}
