import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import type { BillingStatus } from "@/lib/billing/types";
import {
  getPlanFromSafepayId,
  getSafepayConfig,
} from "@/lib/safepay/config.server";
import type { NormalizedSafepaySubscriptionEvent } from "@/lib/safepay/types";

const timestampSchema = z
  .object({
    seconds: z.union([
      z.number().int().nonnegative(),
      z.string().regex(/^\d+$/),
    ]),
    nanos: z.number().int().min(0).max(999_999_999).optional(),
  })
  .passthrough();

const webhookDataSchema = z
  .object({
    id: z.string().optional(),
    plan_id: z.string().optional(),
    customer_email: z.string().email().optional(),
    status: z.string().optional(),
    reference: z.string().optional(),
    transaction_status: z.string().optional(),
    amount: z.union([z.number(), z.string()]).optional(),
    currency: z.string().optional(),
    current_period_start_date: timestampSchema.optional(),
    current_period_end_date: timestampSchema.optional(),
    last_paid_date: timestampSchema.optional(),
  })
  .passthrough();

const webhookSchema = z
  .object({
    token: z.string().min(1),
    version: z.literal("2.0.0"),
    merchant_api_key: z.string().min(1),
    type: z.string().min(1),
    delivery_attempts: z.number().int().nonnegative().optional(),
    data: webhookDataSchema,
    created_at: timestampSchema,
  })
  .passthrough();

type CanonicalSubscriptionEvent = {
  billingStatus: BillingStatus;
  expectedProviderStatus: string;
  expectedTransactionStatus?: string;
  priority: number;
};

const canonicalSubscriptionEvents: Record<
  string,
  CanonicalSubscriptionEvent
> = {
  "subscription.created": {
    billingStatus: "pending",
    expectedProviderStatus: "INCOMPLETE",
    priority: 10,
  },
  "subscription.resumed": {
    billingStatus: "active",
    expectedProviderStatus: "ACTIVE",
    priority: 20,
  },
  "subscription.payment.succeeded": {
    billingStatus: "active",
    expectedProviderStatus: "ACTIVE",
    expectedTransactionStatus: "COMPLETE",
    priority: 30,
  },
  "subscription.paused": {
    billingStatus: "paused",
    expectedProviderStatus: "PAUSED",
    priority: 40,
  },
  "subscription.payment.failed": {
    billingStatus: "unpaid",
    expectedProviderStatus: "UNPAID",
    expectedTransactionStatus: "FAILED",
    priority: 50,
  },
  "subscription.canceled": {
    billingStatus: "canceled",
    expectedProviderStatus: "CANCELED",
    priority: 60,
  },
  "subscription.ended": {
    billingStatus: "ended",
    expectedProviderStatus: "ENDED",
    priority: 70,
  },
};

const checkoutReferencePattern = /^se_[a-f0-9]{32}$/;

export class SafepayWebhookPayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SafepayWebhookPayloadError";
  }
}

function normalizeSignature(signature: string): string {
  return signature.trim().replace(/^sha512=/i, "").toLowerCase();
}

function matchesHmac(
  rawBody: string,
  signature: string,
  secret: string,
): boolean {
  const receivedHex = normalizeSignature(signature);

  if (!/^[a-f0-9]{128}$/.test(receivedHex)) return false;

  const expectedHex = createHmac("sha512", secret)
    .update(Buffer.from(rawBody, "utf8"))
    .digest("hex");
  const received = Buffer.from(receivedHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");

  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function verifySafepayWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  if (!signature) return false;

  const config = getSafepayConfig();
  const secrets = [config.webhookSecret, config.previousWebhookSecret].filter(
    (secret): secret is string => Boolean(secret),
  );

  return secrets.some((secret) => matchesHmac(rawBody, signature, secret));
}

function timestampToIso(
  value: z.infer<typeof timestampSchema> | undefined,
): string | null {
  if (!value) return null;

  const seconds = Number(value.seconds);
  const nanos = value.nanos ?? 0;
  if (!Number.isSafeInteger(seconds) || seconds < 0) return null;

  const date = new Date(seconds * 1000);
  if (Number.isNaN(date.getTime())) return null;

  const wholeSeconds = date.toISOString().slice(0, 19);
  return `${wholeSeconds}.${String(nanos).padStart(9, "0")}Z`;
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const entries = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`);

  return `{${entries.join(",")}}`;
}

function hashBusinessPayload(
  event: z.infer<typeof webhookSchema>,
): string {
  return createHash("sha256")
    .update(
      stableJson({
        token: event.token,
        version: event.version,
        merchant_api_key: event.merchant_api_key,
        type: event.type,
        data: event.data,
        created_at: event.created_at,
      }),
      "utf8",
    )
    .digest("hex");
}

function deriveSubscriptionMutation(
  event: z.infer<typeof webhookSchema>,
): {
  billingStatus: BillingStatus | null;
  eventPriority: number;
  validationError: string | null;
} {
  const contract = canonicalSubscriptionEvents[event.type];

  if (!contract) {
    return {
      billingStatus: null,
      eventPriority: 0,
      validationError: null,
    };
  }

  if (!event.data.id || !event.data.plan_id) {
    return {
      billingStatus: null,
      eventPriority: contract.priority,
      validationError: "Subscription event is missing its id or plan id.",
    };
  }

  if (event.data.status !== contract.expectedProviderStatus) {
    return {
      billingStatus: null,
      eventPriority: contract.priority,
      validationError: "Subscription event has an unexpected provider status.",
    };
  }

  if (
    contract.expectedTransactionStatus &&
    event.data.transaction_status !== contract.expectedTransactionStatus
  ) {
    return {
      billingStatus: null,
      eventPriority: contract.priority,
      validationError: "Subscription event has an unexpected transaction status.",
    };
  }

  if (
    event.type === "subscription.payment.succeeded" &&
    (!event.data.last_paid_date || !event.data.current_period_end_date)
  ) {
    return {
      billingStatus: null,
      eventPriority: contract.priority,
      validationError: "Successful subscription payment is missing paid-through dates.",
    };
  }

  return {
    billingStatus: contract.billingStatus,
    eventPriority: contract.priority,
    validationError: null,
  };
}

function amountToMinor(value: number | string | undefined): number | null {
  if (value === undefined) return null;

  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

export function parseSafepayWebhook(
  rawBody: string,
): NormalizedSafepaySubscriptionEvent {
  let json: unknown;

  try {
    json = JSON.parse(rawBody);
  } catch {
    throw new SyntaxError("Safepay sent invalid JSON.");
  }

  const event = webhookSchema.parse(json);
  const config = getSafepayConfig();

  if (event.merchant_api_key !== config.publicApiKey) {
    throw new SafepayWebhookPayloadError(
      "Safepay event belongs to a different merchant account.",
    );
  }

  const mutation = deriveSubscriptionMutation(event);
  const planId = event.data.plan_id ?? null;
  const plan = planId ? getPlanFromSafepayId(planId) : null;
  const eventCreatedAt = timestampToIso(event.created_at);

  if (!eventCreatedAt) {
    throw new SafepayWebhookPayloadError(
      "Safepay event has an invalid provider timestamp.",
    );
  }

  return {
    eventId: event.token,
    eventType: event.type,
    eventCreatedAt,
    eventCreatedSeconds: Number(event.created_at.seconds),
    eventCreatedNanos: event.created_at.nanos ?? 0,
    eventPriority: mutation.eventPriority,
    deliveryAttempts: event.delivery_attempts ?? 1,
    payload: event as Record<string, unknown>,
    payloadHash: hashBusinessPayload(event),
    validationError:
      mutation.validationError ??
      (mutation.billingStatus && !plan
        ? "Subscription event uses an unconfigured Safepay plan."
        : null),
    subscriptionId: event.data.id ?? null,
    planId,
    plan,
    reference:
      event.data.reference &&
      checkoutReferencePattern.test(event.data.reference)
        ? event.data.reference
        : null,
    providerStatus: event.data.status ?? null,
    billingStatus: plan ? mutation.billingStatus : null,
    amountMinor: amountToMinor(event.data.amount),
    currency: event.data.currency ?? null,
    currentPeriodStart: timestampToIso(
      event.data.current_period_start_date,
    ),
    currentPeriodEnd: timestampToIso(event.data.current_period_end_date),
    lastPaymentAt:
      event.type === "subscription.payment.succeeded"
        ? timestampToIso(event.data.last_paid_date)
        : null,
  };
}
