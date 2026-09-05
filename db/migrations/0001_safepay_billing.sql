BEGIN;

CREATE TABLE IF NOT EXISTS billing_subscriptions (
  reference TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  plan_key TEXT NOT NULL CHECK (plan_key IN ('basic', 'pro')),
  safepay_plan_id TEXT NOT NULL,
  safepay_subscription_id TEXT,
  status TEXT NOT NULL CHECK (
    status IN (
      'pending',
      'active',
      'past_due',
      'unpaid',
      'paused',
      'cancel_pending',
      'canceled',
      'ended',
      'checkout_failed'
    )
  ),
  provider_status TEXT,
  amount_minor BIGINT,
  currency TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  last_payment_at TIMESTAMPTZ,
  last_event_id TEXT,
  last_event_type TEXT,
  last_event_created_at TIMESTAMPTZ,
  last_event_seconds BIGINT,
  last_event_nanos INTEGER CHECK (
    last_event_nanos IS NULL
    OR last_event_nanos BETWEEN 0 AND 999999999
  ),
  last_event_priority SMALLINT,
  cancellation_operation_id TEXT,
  cancellation_previous_status TEXT CHECK (
    cancellation_previous_status IS NULL
    OR cancellation_previous_status IN (
      'active',
      'past_due',
      'unpaid',
      'paused'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS billing_subscriptions_safepay_id_unique
  ON billing_subscriptions (safepay_subscription_id)
  WHERE safepay_subscription_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS billing_subscriptions_clerk_user_status_idx
  ON billing_subscriptions (clerk_user_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS billing_subscriptions_one_pending_per_user
  ON billing_subscriptions (clerk_user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS billing_subscriptions_pending_match_idx
  ON billing_subscriptions (safepay_plan_id, created_at DESC)
  WHERE safepay_subscription_id IS NULL;

CREATE TABLE IF NOT EXISTS billing_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  delivery_attempts INTEGER NOT NULL DEFAULT 1,
  payload JSONB NOT NULL,
  payload_sha256 TEXT NOT NULL CHECK (LENGTH(payload_sha256) = 64),
  provider_created_at TIMESTAMPTZ,
  provider_created_seconds BIGINT NOT NULL,
  provider_created_nanos INTEGER NOT NULL CHECK (
    provider_created_nanos BETWEEN 0 AND 999999999
  ),
  processing_state TEXT NOT NULL CHECK (
    processing_state IN ('matched', 'unmatched', 'ignored')
  ),
  processing_error TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS billing_webhook_events_unprocessed_idx
  ON billing_webhook_events (received_at)
  WHERE processed_at IS NULL;

COMMIT;
