import { randomUUID } from "node:crypto";

import { neon } from "@neondatabase/serverless";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error("Smoke test failed: DATABASE_URL is missing.");
  process.exit(1);
}

async function smokeTest() {
  const sql = neon(databaseUrl);
  const token = randomUUID().replaceAll("-", "");
  const reference = `se_${token}`;
  const userId = `db_smoke_${token}`;
  const subscriptionId = `sub_db_smoke_${token}`;
  const eventId = `evt_db_smoke_${token}`;
  const payloadHash = "0".repeat(64);

  const results = await sql.transaction((transaction) => [
    transaction`
      INSERT INTO billing_subscriptions (
        reference,
        clerk_user_id,
        user_email,
        plan_key,
        safepay_plan_id,
        status
      ) VALUES (
        ${reference},
        ${userId},
        'database-smoke-test@example.invalid',
        'basic',
        'plan_database_smoke_test',
        'pending'
      )
      RETURNING reference
    `,
    transaction`
      INSERT INTO billing_webhook_events (
        event_id,
        event_type,
        payload,
        payload_sha256,
        provider_created_at,
        provider_created_seconds,
        provider_created_nanos,
        processing_state,
        processed_at
      ) VALUES (
        ${eventId},
        'subscription.created',
        '{}'::jsonb,
        ${payloadHash},
        NOW(),
        FLOOR(EXTRACT(EPOCH FROM NOW()))::bigint,
        0,
        'matched',
        NOW()
      )
      RETURNING event_id
    `,
    transaction`
      UPDATE billing_subscriptions
      SET
        safepay_subscription_id = ${subscriptionId},
        status = 'active',
        last_event_id = ${eventId},
        last_event_type = 'subscription.created',
        last_event_created_at = NOW(),
        last_event_seconds = FLOOR(EXTRACT(EPOCH FROM NOW()))::bigint,
        last_event_nanos = 0,
        last_event_priority = 10,
        updated_at = NOW()
      WHERE reference = ${reference}
      RETURNING status, safepay_subscription_id
    `,
    transaction`
      SELECT
        subscription.status,
        event.processing_state
      FROM billing_subscriptions AS subscription
      JOIN billing_webhook_events AS event
        ON event.event_id = subscription.last_event_id
      WHERE subscription.reference = ${reference}
    `,
    transaction`
      DELETE FROM billing_webhook_events
      WHERE event_id = ${eventId}
    `,
    transaction`
      DELETE FROM billing_subscriptions
      WHERE reference = ${reference}
    `,
  ]);

  const verification = results[3]?.[0];
  if (
    verification?.status !== "active" ||
    verification?.processing_state !== "matched"
  ) {
    throw new Error("The billing write/read transition returned unexpected data.");
  }

  const leftovers = await sql`
    SELECT
      EXISTS (
        SELECT 1 FROM billing_subscriptions WHERE reference = ${reference}
      ) OR EXISTS (
        SELECT 1 FROM billing_webhook_events WHERE event_id = ${eventId}
      ) AS exists
  `;

  if (leftovers[0]?.exists) {
    throw new Error("Smoke-test cleanup did not complete.");
  }

  console.log("Database smoke test passed.");
  console.log("- checkout insert succeeded");
  console.log("- webhook insert succeeded");
  console.log("- subscription activation transition succeeded");
  console.log("- test records were removed");
}

smokeTest().catch((error) => {
  console.error("Database smoke test failed:");
  console.error(error instanceof Error ? error.message : "Unknown database error");
  process.exit(1);
});
