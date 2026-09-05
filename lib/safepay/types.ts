import type { BillingPlanKey } from "@/lib/billing/plans";
import type { BillingStatus } from "@/lib/billing/types";

export type NormalizedSafepaySubscriptionEvent = {
  eventId: string;
  eventType: string;
  eventCreatedAt: string;
  eventCreatedSeconds: number;
  eventCreatedNanos: number;
  eventPriority: number;
  deliveryAttempts: number;
  payload: Record<string, unknown>;
  payloadHash: string;
  validationError: string | null;
  subscriptionId: string | null;
  planId: string | null;
  plan: BillingPlanKey | null;
  reference: string | null;
  providerStatus: string | null;
  billingStatus: BillingStatus | null;
  amountMinor: number | null;
  currency: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  lastPaymentAt: string | null;
};

export type SafepayWebhookProcessingResult = {
  duplicate: boolean;
  matched: boolean;
};
