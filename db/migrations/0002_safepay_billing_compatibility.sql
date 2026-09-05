BEGIN;

ALTER TABLE billing_subscriptions
  ADD COLUMN IF NOT EXISTS last_event_created_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_event_seconds BIGINT,
  ADD COLUMN IF NOT EXISTS last_event_nanos INTEGER,
  ADD COLUMN IF NOT EXISTS last_event_priority SMALLINT,
  ADD COLUMN IF NOT EXISTS cancellation_operation_id TEXT,
  ADD COLUMN IF NOT EXISTS cancellation_previous_status TEXT;

ALTER TABLE billing_subscriptions
  DROP CONSTRAINT IF EXISTS billing_subscriptions_status_check,
  DROP CONSTRAINT IF EXISTS billing_subscriptions_last_event_nanos_check,
  DROP CONSTRAINT IF EXISTS billing_subscriptions_cancellation_previous_status_check;

ALTER TABLE billing_subscriptions
  ADD CONSTRAINT billing_subscriptions_status_check CHECK (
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
  ) NOT VALID,
  ADD CONSTRAINT billing_subscriptions_last_event_nanos_check CHECK (
    last_event_nanos IS NULL
    OR last_event_nanos BETWEEN 0 AND 999999999
  ) NOT VALID,
  ADD CONSTRAINT billing_subscriptions_cancellation_previous_status_check CHECK (
    cancellation_previous_status IS NULL
    OR cancellation_previous_status IN (
      'active',
      'past_due',
      'unpaid',
      'paused'
    )
  ) NOT VALID;

UPDATE billing_subscriptions
SET
  last_event_seconds = COALESCE(
    last_event_seconds,
    FLOOR(EXTRACT(EPOCH FROM last_event_created_at))::BIGINT
  ),
  last_event_nanos = COALESCE(
    last_event_nanos,
    (
      (
        EXTRACT(MICROSECONDS FROM last_event_created_at)::BIGINT
        % 1000000
      ) * 1000
    )::INTEGER
  ),
  last_event_priority = COALESCE(
    last_event_priority,
    CASE last_event_type
      WHEN 'subscription.created' THEN 10
      WHEN 'subscription.resumed' THEN 20
      WHEN 'subscription.payment.succeeded' THEN 30
      WHEN 'subscription.paused' THEN 40
      WHEN 'subscription.payment.failed' THEN 50
      WHEN 'subscription.canceled' THEN 60
      WHEN 'subscription.ended' THEN 70
      ELSE 0
    END
  )
WHERE last_event_created_at IS NOT NULL
  AND (
    last_event_seconds IS NULL
    OR last_event_nanos IS NULL
    OR last_event_priority IS NULL
  );

UPDATE billing_subscriptions
SET
  last_event_nanos = COALESCE(last_event_nanos, 0),
  last_event_priority = COALESCE(last_event_priority, 0)
WHERE last_event_seconds IS NOT NULL
  AND (
    last_event_nanos IS NULL
    OR last_event_priority IS NULL
  );

WITH ranked_pending AS (
  SELECT
    reference,
    ROW_NUMBER() OVER (
      PARTITION BY clerk_user_id
      ORDER BY updated_at DESC, created_at DESC, reference DESC
    ) AS pending_rank
  FROM billing_subscriptions
  WHERE status = 'pending'
)
UPDATE billing_subscriptions AS subscription
SET
  status = 'checkout_failed',
  updated_at = NOW()
FROM ranked_pending
WHERE subscription.reference = ranked_pending.reference
  AND ranked_pending.pending_rank > 1;

ALTER TABLE billing_subscriptions
  VALIDATE CONSTRAINT billing_subscriptions_status_check;

ALTER TABLE billing_subscriptions
  VALIDATE CONSTRAINT billing_subscriptions_last_event_nanos_check;

ALTER TABLE billing_subscriptions
  VALIDATE CONSTRAINT billing_subscriptions_cancellation_previous_status_check;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM billing_subscriptions
    WHERE safepay_subscription_id IS NOT NULL
    GROUP BY safepay_subscription_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce unique Safepay subscription IDs: legacy duplicates exist.'
      USING HINT =
        'Reconcile duplicate paid subscriptions with Safepay before rerunning this migration.';
  END IF;
END;
$$;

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

ALTER TABLE billing_webhook_events
  ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER,
  ADD COLUMN IF NOT EXISTS payload_sha256 TEXT,
  ADD COLUMN IF NOT EXISTS provider_created_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS provider_created_seconds BIGINT,
  ADD COLUMN IF NOT EXISTS provider_created_nanos INTEGER,
  ADD COLUMN IF NOT EXISTS processing_state TEXT,
  ADD COLUMN IF NOT EXISTS processing_error TEXT,
  ADD COLUMN IF NOT EXISTS processed_at TIMESTAMPTZ;

UPDATE billing_webhook_events
SET
  delivery_attempts = COALESCE(delivery_attempts, 1),
  provider_created_at = COALESCE(provider_created_at, received_at),
  provider_created_seconds = COALESCE(
    provider_created_seconds,
    FLOOR(
      EXTRACT(EPOCH FROM COALESCE(provider_created_at, received_at))
    )::BIGINT
  ),
  provider_created_nanos = COALESCE(
    provider_created_nanos,
    (
      (
        EXTRACT(
          MICROSECONDS FROM COALESCE(provider_created_at, received_at)
        )::BIGINT % 1000000
      ) * 1000
    )::INTEGER
  ),
  processing_state = COALESCE(processing_state, 'ignored')
WHERE
  delivery_attempts IS NULL
  OR provider_created_at IS NULL
  OR provider_created_seconds IS NULL
  OR provider_created_nanos IS NULL
  OR processing_state IS NULL;

UPDATE billing_webhook_events
SET
  processing_error = COALESCE(
    processing_error,
    'Legacy processing state normalized from: ' || processing_state
  ),
  processing_state = 'ignored'
WHERE processing_state NOT IN ('matched', 'unmatched', 'ignored');

ALTER TABLE billing_webhook_events
  ALTER COLUMN delivery_attempts SET DEFAULT 1,
  ALTER COLUMN delivery_attempts SET NOT NULL,
  ALTER COLUMN provider_created_seconds SET NOT NULL,
  ALTER COLUMN provider_created_nanos SET NOT NULL,
  ALTER COLUMN processing_state SET NOT NULL;

ALTER TABLE billing_webhook_events
  DROP CONSTRAINT IF EXISTS billing_webhook_events_delivery_attempts_check,
  DROP CONSTRAINT IF EXISTS billing_webhook_events_payload_sha256_check,
  DROP CONSTRAINT IF EXISTS billing_webhook_events_provider_created_nanos_check,
  DROP CONSTRAINT IF EXISTS billing_webhook_events_processing_state_check;

ALTER TABLE billing_webhook_events
  ADD CONSTRAINT billing_webhook_events_delivery_attempts_check CHECK (
    delivery_attempts >= 0
  ) NOT VALID,
  ADD CONSTRAINT billing_webhook_events_payload_sha256_check CHECK (
    payload_sha256 IS NULL
    OR (
      LENGTH(payload_sha256) = 64
      AND payload_sha256 ~ '^[0-9a-f]{64}$'
    )
  ) NOT VALID,
  ADD CONSTRAINT billing_webhook_events_provider_created_nanos_check CHECK (
    provider_created_nanos BETWEEN 0 AND 999999999
  ) NOT VALID,
  ADD CONSTRAINT billing_webhook_events_processing_state_check CHECK (
    processing_state IN ('matched', 'unmatched', 'ignored')
  ) NOT VALID;

ALTER TABLE billing_webhook_events
  VALIDATE CONSTRAINT billing_webhook_events_delivery_attempts_check;

ALTER TABLE billing_webhook_events
  VALIDATE CONSTRAINT billing_webhook_events_payload_sha256_check;

ALTER TABLE billing_webhook_events
  VALIDATE CONSTRAINT billing_webhook_events_provider_created_nanos_check;

ALTER TABLE billing_webhook_events
  VALIDATE CONSTRAINT billing_webhook_events_processing_state_check;

CREATE INDEX IF NOT EXISTS billing_webhook_events_unprocessed_idx
  ON billing_webhook_events (received_at)
  WHERE processed_at IS NULL;

COMMIT;
