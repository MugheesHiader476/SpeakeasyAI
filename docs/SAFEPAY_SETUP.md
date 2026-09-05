# Safepay billing setup

SpeakEasy uses Safepay hosted checkout for its recurring Basic and Pro plans.
The browser redirect is never treated as proof of payment: only a valid Safepay
2.0.0 webhook changes paid access.

## 1. Create sandbox plans

Create two active recurring plans in the Safepay sandbox (use the dashboard's
subscription-plan UI when it is enabled for your account, or Safepay's
documented `POST /client/plans/v1/` endpoint):

- Basic — your Basic amount, `PKR`, monthly (or your chosen interval)
- Pro — your Pro amount, `PKR`, monthly (or your chosen interval)

Copy each `plan_...` ID. The amount and billing interval live in Safepay, so the
browser cannot change them.

## 2. Add server-only environment values

Open the existing `.env.local` in the project root and add the Safepay/Neon
variables shown in `.env.example`. Keep the existing Clerk values exactly as
they are.

On Vercel or another host, add the same names in that project's server-side
environment-variable settings. Do not commit `.env.local`.

Credential locations:

- Clerk publishable and secret keys: **Clerk Dashboard → Configure → API keys**
- Public API key and private API secret: **Safepay Dashboard → Developers → API**
- Webhook secret: **Developers → Endpoints → endpoint details → View shared secret**
- Neon URL: **Neon project → Connect → pooled connection string**

Put local values only in `<project root>/.env.local`. Use `.env.example` as the
name-by-name template; never put real values in `.env.example`. In a deployed
environment, put the same variables in the host's encrypted environment or
secret settings. Run `pnpm config:check` after editing them; the command reports
missing or malformed variables without printing their values.

If checkout reports that Safepay rejected the configured credentials, rotate or
copy the **private API secret** from the same sandbox/live environment as the
plan IDs, set it as `SAFEPAY_SECRET_KEY` in `.env.local`, and restart the dev
server. The public API key and webhook shared secret are different credentials
and cannot be used in that field.

Never add the private API secret, webhook secret, or database URL with a
`NEXT_PUBLIC_` prefix.

`SAFEPAY_APP_URL` must be the exact origin where the browser opens SpeakEasy,
for example `http://localhost:3000` in local development or
`https://app.example.com` in production. Checkout and cancellation POSTs reject
other origins.

## 3. Create the Neon billing tables

From the project root, apply every unapplied migration and verify the complete
schema:

```bash
pnpm db:migrate
pnpm db:check
pnpm db:smoke
```

Alternatively, open the Neon SQL Editor and run these files in order:

1. `db/migrations/0001_safepay_billing.sql`
2. `db/migrations/0002_safepay_billing_compatibility.sql`

The second migration upgrades the earlier SpeakEasy Safepay schema after
`0001`; it is not a replacement for `0001`. It adds later billing columns and
indexes that `CREATE TABLE IF NOT EXISTS` cannot add. The two tables keep
checkout/subscription state and deduplicate webhook events.
Clerk user IDs are stored on the subscription row; no Clerk secret is copied to
the database.

If `0002` reports duplicate Safepay subscription IDs, stop and reconcile those
rows with the Safepay dashboard before rerunning it. The migration deliberately
does not guess which paid subscription belongs to which user.

## 4. Register the webhook

In the matching sandbox or live Safepay dashboard, add this endpoint:

`https://YOUR_DOMAIN/api/webhooks/safepay`

For local development, expose the app with an HTTPS tunnel and use that public
URL. Select webhook version **2.0.0** and subscribe to:

- `subscription.created`
- `subscription.canceled`
- `subscription.ended`
- `subscription.paused`
- `subscription.resumed`
- `subscription.payment.succeeded`
- `subscription.payment.failed`

Use the shared secret belonging to that exact endpoint. Sandbox and production
credentials are different.

## 5. Test, then go live

1. Keep `SAFEPAY_ENVIRONMENT=sandbox` and use sandbox keys/plan IDs.
2. Sign in to SpeakEasy and choose Basic or Pro.
3. Complete a Safepay sandbox checkout.
4. Confirm `/billing/success` changes from pending to active after the signed
   webhook arrives.
5. In Neon, confirm the first events were securely matched:

   ```sql
   SELECT event_type, processing_state, processing_error, received_at
   FROM billing_webhook_events
   ORDER BY received_at DESC
   LIMIT 20;
   ```

   Expected subscription events have `processing_state = 'matched'`. SpeakEasy
   deliberately refuses to connect subscriptions by customer email. If a
   sandbox event is `unmatched`, inspect the stored payload and confirm with
   Safepay that the checkout `reference` is present before going live.
6. Test a failed recurring payment and cancellation.
7. For production, replace every Safepay value with its live equivalent, set
   `SAFEPAY_ENVIRONMENT=production`, use the deployed HTTPS origin for
   `SAFEPAY_APP_URL`, and register the production webhook separately.

Relevant Safepay references:

- https://safepay-docs.netlify.app/developers/safepay/api-keys/
- https://safepay-docs.netlify.app/developers/subscriptions/introduction/
- https://safepay-docs.netlify.app/developers/webhooks/overview/
- https://safepay-docs.netlify.app/developers/webhooks/webhook-types/
- https://safepay-docs.netlify.app/developers/webhooks/verify-hmac-signatures/
