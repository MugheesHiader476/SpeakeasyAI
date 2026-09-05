import "server-only";

import {
  neon,
  type NeonQueryFunction,
  NeonDbError,
} from "@neondatabase/serverless";

import type { BillingPlanKey } from "@/lib/billing/plans";
import type {
  BillingStatus,
  BillingSubscription,
} from "@/lib/billing/types";
import type {
  NormalizedSafepaySubscriptionEvent,
  SafepayWebhookProcessingResult,
} from "@/lib/safepay/types";

type BillingRow = {
  reference: string;
  plan_key: BillingPlanKey;
  status: BillingStatus;
  safepay_subscription_id: string | null;
  current_period_start: string | Date | null;
  current_period_end: string | Date | null;
  last_payment_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type WebhookProcessingRow = {
  inserted: boolean;
  matched: boolean;
  applied: boolean;
  existing_payload_hash: string | null;
};

export class BillingDatabaseError extends Error {
  constructor(message = "The billing database is not configured yet.") {
    super(message);
    this.name = "BillingDatabaseError";
  }
}

export function isBillingDatabaseFailure(error: unknown): boolean {
  return error instanceof BillingDatabaseError || error instanceof NeonDbError;
}

type BillingSql = NeonQueryFunction<false, false>;

let cachedSql: BillingSql | undefined;

function getSql(): BillingSql {
  if (cachedSql) return cachedSql;

  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new BillingDatabaseError();
  }

  try {
    const parsedUrl = new URL(databaseUrl);

    if (!["postgres:", "postgresql:"].includes(parsedUrl.protocol)) {
      throw new Error("Unsupported database protocol.");
    }

    cachedSql = neon(databaseUrl);
  } catch {
    throw new BillingDatabaseError(
      "The billing database URL is missing or invalid.",
    );
  }

  return cachedSql;
}

function toIsoString(value: string | Date | null): string | null {
  if (value === null) return null;
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toSubscription(row: BillingRow): BillingSubscription {
  return {
    reference: row.reference,
    plan: row.plan_key,
    status: row.status,
    safepaySubscriptionId: row.safepay_subscription_id,
    currentPeriodStart: toIsoString(row.current_period_start),
    currentPeriodEnd: toIsoString(row.current_period_end),
    lastPaymentAt: toIsoString(row.last_payment_at),
    createdAt: toIsoString(row.created_at)!,
    updatedAt: toIsoString(row.updated_at)!,
  };
}

export async function createPendingBillingCheckout(input: {
  reference: string;
  clerkUserId: string;
  userEmail: string;
  plan: BillingPlanKey;
  safepayPlanId: string;
}): Promise<boolean> {
  const sql = getSql();

  await sql`
    UPDATE billing_subscriptions
    SET status = 'checkout_failed', updated_at = NOW()
    WHERE clerk_user_id = ${input.clerkUserId}
      AND status = 'pending'
      AND created_at < NOW() - INTERVAL '30 minutes'
  `;

  const inserted = await sql`
    INSERT INTO billing_subscriptions (
      reference,
      clerk_user_id,
      user_email,
      plan_key,
      safepay_plan_id,
      status
    ) VALUES (
      ${input.reference},
      ${input.clerkUserId},
      ${input.userEmail.toLowerCase()},
      ${input.plan},
      ${input.safepayPlanId},
      'pending'
    )
    ON CONFLICT (clerk_user_id) WHERE status = 'pending' DO NOTHING
    RETURNING reference
  `;

  return inserted.length > 0;
}

export async function markBillingCheckoutFailed(
  reference: string,
): Promise<void> {
  const sql = getSql();

  await sql`
    UPDATE billing_subscriptions
    SET status = 'checkout_failed', updated_at = NOW()
    WHERE reference = ${reference} AND status = 'pending'
  `;
}

export async function abandonPendingBillingCheckout(
  reference: string,
  clerkUserId: string,
): Promise<void> {
  const sql = getSql();

  await sql`
    UPDATE billing_subscriptions
    SET status = 'checkout_failed', updated_at = NOW()
    WHERE reference = ${reference}
      AND clerk_user_id = ${clerkUserId}
      AND status = 'pending'
  `;
}

export async function getLatestBillingSubscription(
  clerkUserId: string,
  reference?: string,
): Promise<BillingSubscription | null> {
  const sql = getSql();
  const rows = reference
    ? await sql`
        SELECT
          reference,
          plan_key,
          status,
          safepay_subscription_id,
          current_period_start,
          current_period_end,
          last_payment_at,
          created_at,
          updated_at
        FROM billing_subscriptions
        WHERE clerk_user_id = ${clerkUserId} AND reference = ${reference}
        LIMIT 1
      `
    : await sql`
        SELECT
          reference,
          plan_key,
          status,
          safepay_subscription_id,
          current_period_start,
          current_period_end,
          last_payment_at,
          created_at,
          updated_at
        FROM billing_subscriptions
        WHERE clerk_user_id = ${clerkUserId}
        ORDER BY
          CASE
            WHEN status IN (
              'active',
              'past_due',
              'unpaid',
              'paused',
              'cancel_pending'
            ) THEN 0
            WHEN status = 'pending' THEN 1
            ELSE 2
          END,
          updated_at DESC
        LIMIT 1
      `;

  const row = rows[0] as BillingRow | undefined;
  return row ? toSubscription(row) : null;
}

export async function getProviderManagedSubscription(
  clerkUserId: string,
): Promise<BillingSubscription | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      reference,
      plan_key,
      status,
      safepay_subscription_id,
      current_period_start,
      current_period_end,
      last_payment_at,
      created_at,
      updated_at
    FROM billing_subscriptions
    WHERE clerk_user_id = ${clerkUserId}
      AND status IN ('active', 'past_due', 'unpaid', 'paused', 'cancel_pending')
    ORDER BY updated_at DESC
    LIMIT 1
  `;

  const row = rows[0] as BillingRow | undefined;
  return row ? toSubscription(row) : null;
}

export async function beginBillingCancellation(
  reference: string,
  clerkUserId: string,
  operationId: string,
): Promise<boolean> {
  const sql = getSql();

  const updated = await sql`
    UPDATE billing_subscriptions
    SET
      cancellation_previous_status = status,
      cancellation_operation_id = ${operationId},
      status = 'cancel_pending',
      updated_at = NOW()
    WHERE reference = ${reference}
      AND clerk_user_id = ${clerkUserId}
      AND status IN ('active', 'past_due', 'unpaid', 'paused')
    RETURNING reference
  `;

  return updated.length > 0;
}

export async function releaseBillingCancellation(
  reference: string,
  clerkUserId: string,
  operationId: string,
): Promise<void> {
  const sql = getSql();

  await sql`
    UPDATE billing_subscriptions
    SET
      status = cancellation_previous_status,
      cancellation_previous_status = NULL,
      cancellation_operation_id = NULL,
      updated_at = NOW()
    WHERE reference = ${reference}
      AND clerk_user_id = ${clerkUserId}
      AND status = 'cancel_pending'
      AND cancellation_operation_id = ${operationId}
      AND cancellation_previous_status IS NOT NULL
  `;
}

export async function recordSafepaySubscriptionEvent(
  event: NormalizedSafepaySubscriptionEvent,
): Promise<SafepayWebhookProcessingResult> {
  const sql = getSql();
  const payloadJson = JSON.stringify(event.payload);
  const result = await sql`
    WITH candidate AS MATERIALIZED (
      SELECT reference
      FROM billing_subscriptions
      WHERE ${event.billingStatus}::text IS NOT NULL
        AND safepay_plan_id = ${event.planId}
        AND (
          (
            ${event.reference}::text IS NOT NULL
            AND reference = ${event.reference}
            AND (
              safepay_subscription_id IS NULL
              OR safepay_subscription_id = ${event.subscriptionId}
            )
          )
          OR (
            ${event.subscriptionId}::text IS NOT NULL
            AND safepay_subscription_id = ${event.subscriptionId}
          )
        )
      ORDER BY
        CASE
          WHEN reference = ${event.reference} THEN 0
          ELSE 1
        END,
        created_at DESC
      LIMIT 1
    ),
    inserted_event AS (
      INSERT INTO billing_webhook_events (
        event_id,
        event_type,
        delivery_attempts,
        payload,
        payload_sha256,
        provider_created_at,
        provider_created_seconds,
        provider_created_nanos,
        processing_state,
        processing_error,
        processed_at
      ) VALUES (
        ${event.eventId},
        ${event.eventType},
        ${event.deliveryAttempts},
        ${payloadJson}::jsonb,
        ${event.payloadHash},
        ${event.eventCreatedAt}::timestamptz,
        ${event.eventCreatedSeconds},
        ${event.eventCreatedNanos},
        CASE
          WHEN ${event.billingStatus}::text IS NULL THEN 'ignored'
          WHEN EXISTS (SELECT 1 FROM candidate) THEN 'matched'
          ELSE 'unmatched'
        END,
        CASE
          WHEN ${event.validationError}::text IS NOT NULL
            THEN ${event.validationError}
          WHEN ${event.billingStatus}::text IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM candidate)
            THEN 'No matching SpeakEasy checkout was found.'
          ELSE NULL
        END,
        NOW()
      )
      ON CONFLICT (event_id) DO NOTHING
      RETURNING event_id
    ),
    updated_subscription AS (
      UPDATE billing_subscriptions AS subscription
      SET
        safepay_subscription_id = COALESCE(
          subscription.safepay_subscription_id,
          ${event.subscriptionId}
        ),
        status = CASE
          WHEN subscription.status = 'cancel_pending'
            AND ${event.billingStatus}::text NOT IN ('canceled', 'ended')
            THEN subscription.status
          WHEN ${event.eventType} = 'subscription.resumed'
            AND (
              subscription.last_payment_at IS NULL
              OR subscription.current_period_end IS NULL
              OR subscription.current_period_end <= NOW()
            )
            THEN subscription.status
          ELSE ${event.billingStatus}
        END,
        provider_status = ${event.providerStatus},
        amount_minor = COALESCE(${event.amountMinor}, subscription.amount_minor),
        currency = COALESCE(${event.currency}, subscription.currency),
        current_period_start = COALESCE(
          ${event.currentPeriodStart}::timestamptz,
          subscription.current_period_start
        ),
        current_period_end = COALESCE(
          ${event.currentPeriodEnd}::timestamptz,
          subscription.current_period_end
        ),
        last_payment_at = COALESCE(
          ${event.lastPaymentAt}::timestamptz,
          subscription.last_payment_at
        ),
        last_event_id = ${event.eventId},
        last_event_type = ${event.eventType},
        last_event_created_at = ${event.eventCreatedAt}::timestamptz,
        last_event_seconds = ${event.eventCreatedSeconds},
        last_event_nanos = ${event.eventCreatedNanos},
        last_event_priority = ${event.eventPriority},
        cancellation_operation_id = CASE
          WHEN ${event.billingStatus}::text IN ('canceled', 'ended') THEN NULL
          ELSE subscription.cancellation_operation_id
        END,
        cancellation_previous_status = CASE
          WHEN ${event.billingStatus}::text IN ('canceled', 'ended') THEN NULL
          ELSE subscription.cancellation_previous_status
        END,
        updated_at = NOW()
      FROM candidate, inserted_event
      WHERE subscription.reference = candidate.reference
        AND (
          subscription.last_event_seconds IS NULL
          OR (
            subscription.last_event_seconds,
            subscription.last_event_nanos,
            subscription.last_event_priority
          ) < (
            ${event.eventCreatedSeconds}::bigint,
            ${event.eventCreatedNanos}::integer,
            ${event.eventPriority}::smallint
          )
        )
      RETURNING subscription.reference
    )
    SELECT
      EXISTS (SELECT 1 FROM inserted_event) AS inserted,
      EXISTS (SELECT 1 FROM candidate) AS matched,
      EXISTS (SELECT 1 FROM updated_subscription) AS applied,
      (
        SELECT payload_sha256
        FROM billing_webhook_events
        WHERE event_id = ${event.eventId}
      ) AS existing_payload_hash
  `;
  const row = result[0] as WebhookProcessingRow;

  if (!row.inserted) {
    if (
      row.existing_payload_hash &&
      row.existing_payload_hash !== event.payloadHash
    ) {
      throw new BillingDatabaseError(
        "Safepay reused an event token with a different business payload.",
      );
    }

    return { duplicate: true, matched: row.matched };
  }

  return { duplicate: false, matched: row.matched && row.applied };
}
