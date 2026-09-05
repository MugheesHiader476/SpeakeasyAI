import { auth } from "@clerk/nextjs/server";

import { hasPaidAccess } from "@/lib/billing/types";
import { getLatestBillingSubscription } from "@/lib/db/billing.server";

export const runtime = "nodejs";

const referencePattern = /^se_[a-f0-9]{32}$/;
const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
};

export async function GET(request: Request) {
  const { userId } = await auth();

  if (!userId) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: privateHeaders },
    );
  }

  const reference = new URL(request.url).searchParams.get("reference");

  if (reference && !referencePattern.test(reference)) {
    return Response.json(
      { error: "Invalid checkout reference." },
      { status: 400, headers: privateHeaders },
    );
  }

  try {
    const subscription = await getLatestBillingSubscription(
      userId,
      reference ?? undefined,
    );

    return Response.json(
      {
        subscription: subscription
          ? {
              reference: subscription.reference,
              plan: subscription.plan,
              status: subscription.status,
              currentPeriodStart: subscription.currentPeriodStart,
              currentPeriodEnd: subscription.currentPeriodEnd,
              lastPaymentAt: subscription.lastPaymentAt,
              updatedAt: subscription.updatedAt,
            }
          : null,
        hasAccess: subscription ? hasPaidAccess(subscription) : false,
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    console.error("Billing status could not be loaded", {
      error: error instanceof Error ? error.name : "UnknownError",
    });

    return Response.json(
      { error: "Billing status is temporarily unavailable." },
      { status: 503, headers: privateHeaders },
    );
  }
}
