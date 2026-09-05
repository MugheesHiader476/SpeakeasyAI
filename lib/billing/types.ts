import type { BillingPlanKey } from "@/lib/billing/plans";

export const billingStatuses = [
  "pending",
  "active",
  "past_due",
  "unpaid",
  "paused",
  "cancel_pending",
  "canceled",
  "ended",
  "checkout_failed",
] as const;

export type BillingStatus = (typeof billingStatuses)[number];

export type BillingSubscription = {
  reference: string;
  plan: BillingPlanKey;
  status: BillingStatus;
  safepaySubscriptionId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  lastPaymentAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export function hasPaidAccess(
  subscription: Pick<
    BillingSubscription,
    "status" | "lastPaymentAt" | "currentPeriodEnd"
  >,
  now = new Date(),
): boolean {
  if (
    subscription.status !== "active" ||
    !subscription.lastPaymentAt ||
    !subscription.currentPeriodEnd
  ) {
    return false;
  }

  const paidThrough = new Date(subscription.currentPeriodEnd);
  return !Number.isNaN(paidThrough.getTime()) && paidThrough > now;
}
