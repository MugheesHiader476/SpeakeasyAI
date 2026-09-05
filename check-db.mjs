import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { neon } from "@neondatabase/serverless";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  console.error("Database check failed: DATABASE_URL is missing.");
  console.error("Add it to .env.local or the deployment secret manager.");
  process.exit(1);
}

const requiredColumns = {
  billing_subscriptions: [
    "reference",
    "clerk_user_id",
    "user_email",
    "plan_key",
    "safepay_plan_id",
    "safepay_subscription_id",
    "status",
    "provider_status",
    "amount_minor",
    "currency",
    "current_period_start",
    "current_period_end",
    "last_payment_at",
    "last_event_id",
    "last_event_type",
    "last_event_created_at",
    "last_event_seconds",
    "last_event_nanos",
    "last_event_priority",
    "cancellation_operation_id",
    "cancellation_previous_status",
    "created_at",
    "updated_at",
  ],
  billing_webhook_events: [
    "event_id",
    "event_type",
    "delivery_attempts",
    "payload",
    "payload_sha256",
    "provider_created_at",
    "provider_created_seconds",
    "provider_created_nanos",
    "processing_state",
    "processing_error",
    "received_at",
    "processed_at",
  ],
};

const requiredIndexes = [
  "billing_subscriptions_clerk_user_status_idx",
  "billing_subscriptions_one_pending_per_user",
  "billing_subscriptions_pending_match_idx",
  "billing_subscriptions_pkey",
  "billing_subscriptions_safepay_id_unique",
  "billing_webhook_events_pkey",
  "billing_webhook_events_unprocessed_idx",
];

const requiredConstraints = [
  "billing_subscriptions_cancellation_previous_status_check",
  "billing_subscriptions_last_event_nanos_check",
  "billing_subscriptions_plan_key_check",
  "billing_subscriptions_status_check",
  "billing_webhook_events_delivery_attempts_check",
  "billing_webhook_events_payload_sha256_check",
  "billing_webhook_events_processing_state_check",
  "billing_webhook_events_provider_created_nanos_check",
];

function fail(messages) {
  console.error("Database check failed:");
  for (const message of messages) console.error(`- ${message}`);
  console.error("Run `pnpm db:migrate`, then run this check again.");
  process.exit(1);
}

async function localMigrationChecksums() {
  const migrationsDirectory = path.join(process.cwd(), "db", "migrations");
  const filenames = (await readdir(migrationsDirectory))
    .filter((filename) => /^\d+.*\.sql$/.test(filename))
    .sort();

  return Promise.all(
    filenames.map(async (filename) => {
      const contents = await readFile(path.join(migrationsDirectory, filename));
      return {
        version: filename,
        checksum: createHash("sha256").update(contents).digest("hex"),
      };
    }),
  );
}

async function checkDatabase() {
  const sql = neon(databaseUrl);
  const expectedMigrations = await localMigrationChecksums();

  const [columns, indexes, constraints, migrationTable, integrity, activity] =
    await Promise.all([
      sql`
        SELECT table_name, column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name IN ('billing_subscriptions', 'billing_webhook_events')
      `,
      sql`
        SELECT indexname
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename IN ('billing_subscriptions', 'billing_webhook_events')
      `,
      sql`
        SELECT conname, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE connamespace = 'public'::regnamespace
          AND conrelid IN (
            to_regclass('public.billing_subscriptions'),
            to_regclass('public.billing_webhook_events')
          )
      `,
      sql`
        SELECT to_regclass('public.speakeasy_schema_migrations') IS NOT NULL
          AS exists
      `,
      sql`
        SELECT
          COUNT(*) FILTER (
            WHERE (last_event_seconds IS NULL)
              <> (last_event_nanos IS NULL)
              OR (last_event_seconds IS NULL)
              <> (last_event_priority IS NULL)
          )::integer AS partial_event_order,
          COUNT(*) FILTER (
            WHERE status = 'cancel_pending'
              AND (
                cancellation_operation_id IS NULL
                OR cancellation_previous_status IS NULL
              )
          )::integer AS broken_cancel_leases,
          COUNT(*) FILTER (
            WHERE status <> 'cancel_pending'
              AND (
                cancellation_operation_id IS NOT NULL
                OR cancellation_previous_status IS NOT NULL
              )
          )::integer AS stale_cancel_leases,
          COUNT(*) FILTER (
            WHERE status IN (
              'active', 'past_due', 'unpaid', 'paused', 'cancel_pending'
            )
              AND safepay_subscription_id IS NULL
          )::integer AS managed_without_provider_id
        FROM billing_subscriptions
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::integer FROM billing_subscriptions)
            AS subscriptions,
          (SELECT COUNT(*)::integer FROM billing_webhook_events)
            AS webhook_events,
          (SELECT COUNT(*)::integer FROM billing_webhook_events
            WHERE processing_state = 'unmatched') AS unmatched_events,
          (SELECT COUNT(*)::integer FROM billing_subscriptions
            WHERE status = 'pending'
              AND created_at < NOW() - INTERVAL '30 minutes') AS stale_pending
      `,
    ]);

  const errors = [];
  const actualColumns = new Map();

  for (const row of columns) {
    const tableColumns = actualColumns.get(row.table_name) ?? new Set();
    tableColumns.add(row.column_name);
    actualColumns.set(row.table_name, tableColumns);
  }

  for (const [table, expectedColumns] of Object.entries(requiredColumns)) {
    const tableColumns = actualColumns.get(table);
    if (!tableColumns) {
      errors.push(`missing table: ${table}`);
      continue;
    }

    for (const column of expectedColumns) {
      if (!tableColumns.has(column)) errors.push(`missing column: ${table}.${column}`);
    }
  }

  const actualIndexes = new Set(indexes.map((row) => row.indexname));
  for (const index of requiredIndexes) {
    if (!actualIndexes.has(index)) errors.push(`missing index: ${index}`);
  }

  const actualConstraints = new Map(
    constraints.map((row) => [row.conname, row.definition]),
  );
  for (const constraint of requiredConstraints) {
    if (!actualConstraints.has(constraint)) {
      errors.push(`missing constraint: ${constraint}`);
    }
  }

  const payloadConstraint =
    actualConstraints.get("billing_webhook_events_payload_sha256_check") ?? "";
  if (!payloadConstraint.includes("^[0-9a-f]{64}$")) {
    errors.push("webhook payload hashes are not restricted to lowercase SHA-256");
  }

  const integrityRow = integrity[0];
  for (const [name, count] of Object.entries(integrityRow)) {
    if (Number(count) > 0) errors.push(`${name}: ${count} inconsistent row(s)`);
  }

  if (!migrationTable[0]?.exists) {
    errors.push("migration history table is missing");
  } else {
    const appliedMigrations = await sql`
      SELECT version, checksum
      FROM speakeasy_schema_migrations
      ORDER BY version
    `;
    const appliedByVersion = new Map(
      appliedMigrations.map((row) => [row.version, row.checksum]),
    );

    for (const migration of expectedMigrations) {
      const appliedChecksum = appliedByVersion.get(migration.version);
      if (!appliedChecksum) {
        errors.push(`migration not recorded: ${migration.version}`);
      } else if (appliedChecksum !== migration.checksum) {
        errors.push(`migration changed after application: ${migration.version}`);
      }
    }
  }

  if (errors.length > 0) fail(errors);

  const activityRow = activity[0];
  console.log("Database check passed.");
  console.log(`- ${expectedMigrations.length} migration(s) applied and verified`);
  console.log(`- ${activityRow.subscriptions} subscription row(s)`);
  console.log(`- ${activityRow.webhook_events} webhook event row(s)`);

  if (Number(activityRow.unmatched_events) > 0) {
    console.warn(`Warning: ${activityRow.unmatched_events} webhook event(s) are unmatched.`);
  }
  if (Number(activityRow.stale_pending) > 0) {
    console.warn(`Warning: ${activityRow.stale_pending} pending checkout(s) are stale.`);
  }
  if (Number(activityRow.webhook_events) === 0) {
    console.warn("Warning: no webhook has been received yet; complete a sandbox checkout.");
  }
}

checkDatabase().catch((error) => {
  console.error("Database check failed:");
  console.error(error instanceof Error ? error.message : "Unknown database error");
  process.exit(1);
});
