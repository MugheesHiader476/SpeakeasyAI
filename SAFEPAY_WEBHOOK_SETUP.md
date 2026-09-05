# Safepay Webhook Implementation Guide

SpeakEasy has a Safepay webhook implementation in place. This guide explains
what is implemented and what still must be configured and tested before
production use.

---

## 📋 What's Already Implemented

### Files Created

| File | Purpose |
|------|---------|
| [`app/api/webhooks/safepay/route.ts`](app/api/webhooks/safepay/route.ts) | HTTP POST endpoint that receives Safepay webhook events |
| [`lib/safepay/webhook.server.ts`](lib/safepay/webhook.server.ts) | Webhook signature verification (HMAC-SHA512) & event parsing |
| [`lib/safepay/config.server.ts`](lib/safepay/config.server.ts) | Environment variable validation & Safepay config loader |
| [`lib/safepay/client.server.ts`](lib/safepay/client.server.ts) | Native Safepay API requests and hosted checkout URL creation |
| [`lib/db/billing.server.ts`](lib/db/billing.server.ts) | Database operations for subscriptions & webhook events |
| [`db/migrations/0001_safepay_billing.sql`](db/migrations/0001_safepay_billing.sql) | Neon database schema (billing tables) |
| [`db/migrations/0002_safepay_billing_compatibility.sql`](db/migrations/0002_safepay_billing_compatibility.sql) | Idempotent compatibility columns, constraints, and indexes |

### Security Features

✅ **HMAC-SHA512 Signature Verification**
- Every webhook from Safepay is cryptographically signed
- Verified using `SAFEPAY_WEBHOOK_SECRET` from your Safepay Developers dashboard
- Invalid signatures are rejected with HTTP 400
- Uses timing-safe comparison to prevent timing attacks

✅ **Idempotent Event Processing**
- Same webhook cannot credit a user twice
- Duplicate events are safely ignored
- Event ID deduplication in database

✅ **Never Trust Browser Redirects**
- Payment only confirmed when signed webhook arrives
- Checkout success URL is informational only
- Database authoritative source is the verified webhook

✅ **Environment Validation**
- Missing or invalid config is rejected when a billing or webhook route uses it
- Routes return a service-unavailable response instead of silently continuing

✅ **Safe Logging**
- Failure logs use error names and safe provider status/code fields
- Secret values, authorization tokens, and card data are not logged

---

## 🔧 Environment Variables Setup

Use the variable names from `.env.example` in your local `.env.local`:

```bash
# Safepay Configuration
SAFEPAY_ENVIRONMENT=sandbox
SAFEPAY_PUBLIC_API_KEY=sec_replace_with_public_api_key
SAFEPAY_SECRET_KEY=replace_with_private_api_secret
SAFEPAY_WEBHOOK_SECRET=replace_with_endpoint_hmac_secret
SAFEPAY_BASIC_PLAN_ID=plan_replace_with_basic_plan_id
SAFEPAY_PRO_PLAN_ID=plan_replace_with_pro_plan_id
SAFEPAY_APP_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://user:password@host.neon.tech/database
```

**Important Security Rules:**
- ❌ Never add `NEXT_PUBLIC_` prefix to `SAFEPAY_SECRET_KEY`, `SAFEPAY_WEBHOOK_SECRET`, or `DATABASE_URL`
- ❌ Never commit `.env.local` (it's in `.gitignore`)
- ✅ Store secrets securely on hosting platforms (Vercel, Railway, etc.)

---

## 🌐 Step 1: Expose Localhost with ngrok

Safepay Sandbox cannot reach your local machine. Use ngrok to create a public HTTPS tunnel.

### Install ngrok

Download from [ngrok.com](https://ngrok.com/download) or install via package manager:

```bash
# macOS (Homebrew)
brew install ngrok

# Linux (apt)
sudo apt install ngrok

# Or download directly from https://ngrok.com/download
```

### Start the Tunnel

In a **new terminal**, run:

```bash
ngrok http 3000
```

**Output example:**
```
ngrok                                                                                   (Ctrl+C to quit)

Session Status                online
Account                       you@example.com (Plan: Free)
Version                       3.3.0
Region                        us-central (US)
Forwarding                    https://abc123xyz.ngrok-free.app -> http://localhost:3000

Connections                   ttl     opn     rt1     rt5     p50     p95
                              0       0       0.00    0.00    0.00    0.00
```

**Copy your ngrok URL:** `https://abc123xyz.ngrok-free.app`

Replace `abc123xyz.ngrok-free.app` with your actual generated URL.

---

## 📡 Step 2: Register Webhook Endpoint in Safepay

1. Go to [Safepay Sandbox Dashboard](https://sandbox.api.getsafepay.com/dashboard)
2. Navigate: **Developer** → **Endpoints**
3. Click **+ Add an endpoint**
4. In the "Webhook link" field, enter:

```
https://YOUR_NGROK_URL/api/webhooks/safepay
```

**Example:**
```
https://abc123xyz.ngrok-free.app/api/webhooks/safepay
```

5. Keep **Version: 2.0.0** (required)
6. Subscribe to these events:
   - ✅ `subscription.created`
   - ✅ `subscription.canceled`
   - ✅ `subscription.ended`
   - ✅ `subscription.paused`
   - ✅ `subscription.resumed`
   - ✅ `subscription.payment.succeeded`
   - ✅ `subscription.payment.failed`

7. Click **Create**

---

## 🔐 Step 3: Get the Webhook Secret

1. In Safepay Dashboard: **Developer** → **Endpoints**
2. Find your newly created endpoint
3. Click **View shared secret**
4. Copy the exact shared secret shown for that endpoint. Do not infer a prefix.

Paste it into `.env.local`:

```bash
SAFEPAY_WEBHOOK_SECRET=replace_with_endpoint_hmac_secret
```

### Optional: Webhook Secret Rotation

If you rotate the webhook secret on Safepay, you can support both old and new secrets briefly:

```bash
SAFEPAY_WEBHOOK_SECRET=replace_with_new_endpoint_hmac_secret
SAFEPAY_PREVIOUS_WEBHOOK_SECRET=replace_with_previous_endpoint_hmac_secret
```

The code accepts both until you remove the old one.

---

## 🧪 Step 4: Complete Full Setup (Database & Plans)

### Create Sandbox Plans in Safepay

1. Go to [Safepay Sandbox Dashboard](https://sandbox.api.getsafepay.com/dashboard)
2. Navigate: **Subscription Plans**
3. Create two recurring plans:
   - **Basic** — Enter amount (e.g., 999 PKR), monthly
   - **Pro** — Enter amount (e.g., 2499 PKR), monthly
4. Copy the `plan_xxxxx` IDs for each

Add to `.env.local`:

```bash
SAFEPAY_BASIC_PLAN_ID=plan_xxxxxxxxxxxxxxxxxxxxx
SAFEPAY_PRO_PLAN_ID=plan_xxxxxxxxxxxxxxxxxxxxx
```

### Create Neon Database & Run Migration

1. Create a Neon project at [neon.tech](https://neon.tech)
2. Get your pooled connection string and add to `.env.local`:

```bash
DATABASE_URL=postgresql://user:password@host.neon.tech/database?sslmode=require
```

3. Run [`db/migrations/0001_safepay_billing.sql`](db/migrations/0001_safepay_billing.sql) in the Neon SQL Editor.
4. Then run [`db/migrations/0002_safepay_billing_compatibility.sql`](db/migrations/0002_safepay_billing_compatibility.sql).

This creates two tables:
- `billing_subscriptions` — stores user subscriptions
- `billing_webhook_events` — deduplicates webhook events

### Get Safepay API Keys

1. Go to **Developer** → **API** in Safepay Dashboard
2. Copy the **Public API Key** exactly as shown.
3. Copy the separate **Private API Secret** exactly as shown.

Add to `.env.local`:

```bash
SAFEPAY_PUBLIC_API_KEY=sec_replace_with_public_api_key
SAFEPAY_SECRET_KEY=replace_with_private_api_secret
```

---

## ✅ Testing Procedure

### Terminal 1: Start Next.js Dev Server

```bash
pnpm dev
```

Wait for output similar to:
```
✓ Ready in ...ms
- Local: http://localhost:3000
```

### Terminal 2: Start ngrok Tunnel

```bash
ngrok http 3000
```

Copy your ngrok URL. If you haven't registered it in Safepay yet, do that now.

### Inspect webhook delivery

Use the endpoint-delivery view exposed by your Safepay dashboard and/or the
HTTPS tunnel inspector. Do not call undocumented log endpoints or put API
credentials in shell history.

### Step-by-Step Test

1. **Sign in** to http://localhost:3000 (create account via Clerk if needed)
2. **Go to Pricing** and click **Checkout** for Basic or Pro plan
3. **Complete Safepay Sandbox Checkout** with the test payment method Safepay
   documents for the current sandbox. Do not assume another gateway's test-card
   values.
4. **You'll be redirected** to `/billing/success?reference=se_xxxxx`
5. **Confirm endpoint delivery** in Safepay or the tunnel inspector.
6. **Check Neon** to confirm the event was matched and the subscription was
   updated:

```sql
SELECT event_type, processing_state, processing_error, received_at
FROM billing_webhook_events
ORDER BY received_at DESC
LIMIT 20;
```

Expected subscription events have `processing_state = 'matched'`. Then query
`billing_subscriptions` and confirm a successful payment made the plan active.

---

## 🔍 Understanding the Webhook Flow

### How Signature Verification Works

Safepay sends:
```
Header: x-sfpy-signature: sha512=abc123...
Body: {"type":"subscription.payment.succeeded","data":{...}}
```

Your webhook code:
1. Reads the raw request body (before JSON parsing)
2. Computes: `HMAC-SHA512(raw_body, SAFEPAY_WEBHOOK_SECRET)`
3. Compares with `x-sfpy-signature` header using timing-safe comparison
4. Rejects if mismatch (HTTP 400)

This provides payload authenticity and integrity. The database's unique event
token and payload hash mitigate exact webhook replays; HMAC alone does not stop
an attacker from resending a previously captured valid request.

### Event Processing

After verification:
1. Parse JSON to extract: `type`, `data.id`, `data.status`, `data.reference`
2. Look up matching checkout in `billing_subscriptions`
3. Update subscription status using the supported states such as `pending`,
   `active`, `unpaid`, `paused`, `canceled`, and `ended`
4. Mark event as processed to prevent duplicates

If same event arrives twice:
- First: stored in `billing_webhook_events`
- Second: matched by `event_id`, returns duplicate flag, doesn't double-credit

### Safe Logging

In [`app/api/webhooks/safepay/route.ts`](app/api/webhooks/safepay/route.ts):

```typescript
console.error("Safepay webhook processing failed", {
  error: error instanceof Error ? error.name : "UnknownError",
  // Never logs the actual error message if it contains secrets
});
```

Returns to Safepay:
```json
{
  "received": true,
  "duplicate": false,
  "matched": true
}
```

The route returns a successful JSON response for accepted deliveries and an
error status for invalid or failed processing. Consult Safepay's current
delivery policy for retry timing.

---

## 🚨 Troubleshooting

### "Safepay is not configured"

```
SafepayConfigurationError: Safepay configuration is missing or invalid: ...
```

**Check:**
- [ ] All required `.env.local` variables are set
- [ ] No typos in variable names (must be exact)
- [ ] `SAFEPAY_ENVIRONMENT` is `sandbox` or `production`
- [ ] Plan IDs start with `plan_`
- [ ] Public API key was copied from **Developers → API** in the matching environment
- [ ] Private API secret is the separate secret from that same page and environment
- [ ] Webhook secret is the shared secret for this exact endpoint

Restart Next.js: `pnpm dev`

### "Invalid Safepay signature"

```
HTTP 400: Invalid Safepay signature
```

**Check:**
- [ ] ngrok URL is updated in Safepay dashboard
- [ ] Webhook secret in `.env.local` matches Safepay dashboard
- [ ] You haven't restarted ngrok (URL changed)

**If you restarted ngrok:**
1. Copy the new ngrok URL
2. Update Safepay endpoint webhook URL
3. Create a new webhook endpoint (old one won't work)
4. Get the new webhook secret

### "Payload too large"

```
HTTP 413: Payload too large
```

Webhook exceeded 256KB. This is rare. Check Safepay webhook logs for details.

### Webhook not arriving

1. **Confirm ngrok is running** and tunnel is active
2. **Check ngrok logs** for incoming requests:
   - Open http://127.0.0.1:4040 (ngrok local dashboard)
   - Look for POST requests to `/api/webhooks/safepay`
3. **Check the Safepay endpoint delivery view**, if exposed for your account,
   for the response status and delivery details
4. **Check Next.js terminal** for errors

---

## 📊 Database Schema

Run both migration files in order. They are the schema source of truth:

1. [`db/migrations/0001_safepay_billing.sql`](db/migrations/0001_safepay_billing.sql)
2. [`db/migrations/0002_safepay_billing_compatibility.sql`](db/migrations/0002_safepay_billing_compatibility.sql)

Do not copy a shortened schema from documentation: the live implementation
depends on ordering, cancellation-lease, payload-hash, and processing-state
columns and their associated constraints/indexes.

---

## 🚀 Production Deployment

When ready to go live:

### Step 1: Create Live Plans & Get Keys

1. In Safepay Dashboard, switch to **Production**
2. Create two **recurring** subscription plans
3. Get **Production API Key** and **Private Secret**
4. Create a **Production Webhook Endpoint**
5. Get the **Production Webhook Secret**

### Step 2: Update Environment Variables

On your hosting platform (Vercel, Railway, etc.):

```bash
SAFEPAY_ENVIRONMENT=production
SAFEPAY_PUBLIC_API_KEY=sec_replace_with_live_public_api_key
SAFEPAY_SECRET_KEY=replace_with_live_private_api_secret
SAFEPAY_WEBHOOK_SECRET=replace_with_live_endpoint_hmac_secret
SAFEPAY_BASIC_PLAN_ID=plan_replace_with_live_basic_plan_id
SAFEPAY_PRO_PLAN_ID=plan_replace_with_live_pro_plan_id
SAFEPAY_APP_URL=https://yourdomain.com  # ⚠️ MUST be HTTPS
DATABASE_URL=postgresql://...production...
```

### Step 3: Webhook URL

Update Safepay Production Webhook Endpoint to:

```
https://yourdomain.com/api/webhooks/safepay
```

### Step 4: Test Live

1. Process a real test payment
2. Confirm webhook arrives
3. Verify subscription status in database
4. Check Safepay webhook logs

---

## 📖 References

- [Safepay Subscription Docs](https://safepay-docs.netlify.app/developers/subscriptions/introduction/)
- [Safepay Webhook Spec](https://safepay-docs.netlify.app/developers/webhooks/subscription-webhooks/)
- [Safepay API Keys](https://safepay-docs.netlify.app/developers/safepay/api-keys/)
- [Neon PostgreSQL](https://neon.tech)
- [ngrok Docs](https://ngrok.com/docs)

---

## 🎯 Summary

✅ **Already done:**
- Webhook route created
- HMAC-SHA512 signature verification
- Event parsing & idempotent processing
- Database schema ready
- Comprehensive error handling
- Safe logging

🔧 **You need to do:**
1. Fill `.env.local` with your Safepay keys & plans
2. Create the Neon database and run migrations 0001 and 0002 in order
3. Run ngrok tunnel
4. Register webhook endpoint in Safepay
5. Get webhook secret from Safepay
6. Test with sandbox payment
7. Deploy & go live

The handler is implemented, but production readiness still requires successful
sandbox checkout, signed-webhook matching, cancellation testing, credential
rotation where needed, and a separate live-environment validation.
