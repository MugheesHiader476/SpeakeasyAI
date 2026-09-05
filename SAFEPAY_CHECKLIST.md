# Safepay Setup Quickstart Checklist

## 📋 Complete Checklist (Follow in Order)

### Phase 1: Safepay Sandbox Setup (15-20 minutes)

- [ ] **1.1** Create two recurring subscription plans in [Safepay Sandbox Dashboard](https://sandbox.api.getsafepay.com/dashboard)
  - [ ] Basic plan (e.g., 999 PKR/month)
  - [ ] Pro plan (e.g., 2499 PKR/month)
  - [ ] Copy both `plan_xxxxx` IDs

- [ ] **1.2** Get API credentials from **Developer → API**
  - [ ] Copy the Public API Key exactly as shown
  - [ ] Copy the separate Private API Secret exactly as shown

### Phase 2: Local Development Setup (10-15 minutes)

- [ ] **2.1** Add values to `.env.local`:
  ```bash
  SAFEPAY_ENVIRONMENT=sandbox
  SAFEPAY_PUBLIC_API_KEY=sec_replace_with_public_api_key
  SAFEPAY_SECRET_KEY=replace_with_private_api_secret
  SAFEPAY_BASIC_PLAN_ID=plan_replace_with_basic_plan_id
  SAFEPAY_PRO_PLAN_ID=plan_replace_with_pro_plan_id
  SAFEPAY_APP_URL=http://localhost:3000
  ```

- [ ] **2.2** Start Next.js dev server:
  ```bash
  pnpm dev
  ```
  Wait for: `✓ Ready in ...ms`

### Phase 3: Webhook Tunnel with ngrok (5 minutes)

- [ ] **3.1** Install ngrok: https://ngrok.com/download

- [ ] **3.2** Start ngrok in a new terminal:
  ```bash
  ngrok http 3000
  ```

- [ ] **3.3** Copy the HTTPS URL (example: `https://abc123xyz.ngrok-free.app`)

- [ ] **3.4** Verify tunnel works:
  ```
  Visit https://YOUR_NGROK_URL (should redirect to localhost:3000)
  ```

### Phase 4: Register Webhook Endpoint (5 minutes)

- [ ] **4.1** Go to [Safepay Dashboard](https://sandbox.api.getsafepay.com/dashboard) → **Developer** → **Endpoints**

- [ ] **4.2** Click **+ Add an endpoint**

- [ ] **4.3** Enter webhook URL:
  ```
  https://YOUR_NGROK_URL/api/webhooks/safepay
  ```
  Example: `https://abc123xyz.ngrok-free.app/api/webhooks/safepay`

- [ ] **4.4** Ensure **Version: 2.0.0** is selected

- [ ] **4.5** Check all required events:
  - [ ] subscription.created
  - [ ] subscription.canceled
  - [ ] subscription.ended
  - [ ] subscription.paused
  - [ ] subscription.resumed
  - [ ] subscription.payment.succeeded
  - [ ] subscription.payment.failed

- [ ] **4.6** Click **Create**

### Phase 5: Get Webhook Secret (2 minutes)

- [ ] **5.1** In Safepay Dashboard → **Developer** → **Endpoints** → find your endpoint

- [ ] **5.2** Click **View shared secret**

- [ ] **5.3** Copy the exact endpoint shared secret (do not infer a prefix)

- [ ] **5.4** Add to `.env.local`:
  ```bash
  SAFEPAY_WEBHOOK_SECRET=replace_with_endpoint_hmac_secret
  ```

- [ ] **5.5** Restart Next.js: `pnpm dev`

### Phase 6: Database Setup (10-15 minutes)

- [ ] **6.1** Create Neon project: https://neon.tech/app/projects

- [ ] **6.2** Get pooled connection string

- [ ] **6.3** Add to `.env.local`:
  ```bash
  DATABASE_URL=postgresql://user:password@host.neon.tech/database?sslmode=require
  ```

- [ ] **6.4** Copy SQL from [`db/migrations/0001_safepay_billing.sql`](db/migrations/0001_safepay_billing.sql)

- [ ] **6.5** Execute migration 0001, then execute [`db/migrations/0002_safepay_billing_compatibility.sql`](db/migrations/0002_safepay_billing_compatibility.sql)

- [ ] **6.6** Verify tables were created:
  ```sql
  SELECT tablename FROM pg_tables 
  WHERE schemaname = 'public' AND tablename LIKE 'billing%';
  ```

### Phase 7: Test End-to-End (10 minutes)

**Ensure running:**
- Terminal 1: `pnpm dev` (Next.js)
- Terminal 2: `ngrok http 3000` (Tunnel)

**Test payment:**
- [ ] **7.1** Visit http://localhost:3000
- [ ] **7.2** Sign in (create Clerk account if needed)
- [ ] **7.3** Click "Pricing" or navigate to checkout
- [ ] **7.4** Click **Choose Basic** or **Choose Pro**
- [ ] **7.5** Complete checkout with the test payment method documented by
      Safepay for the current sandbox. Do not assume Stripe test-card values.
- [ ] **7.6** Confirm the endpoint delivery in the Safepay dashboard or HTTPS
      tunnel inspector; the application logs failures, not a success banner.

**Verify in database:**
- [ ] **7.7** Query Neon:
  ```sql
  SELECT reference, plan_key, status, updated_at
  FROM billing_subscriptions
  ORDER BY updated_at DESC LIMIT 1;
  ```
  Should show: `status = 'active'`

**Check webhook delivery:**
- [ ] **7.8** Inspect the endpoint delivery result in Safepay and confirm the
      corresponding database event has `processing_state = 'matched'`.

---

## 🔑 Environment Variables Reference

### Required
```bash
SAFEPAY_ENVIRONMENT=sandbox
SAFEPAY_PUBLIC_API_KEY=sec_replace_with_public_api_key
SAFEPAY_SECRET_KEY=replace_with_private_api_secret
SAFEPAY_WEBHOOK_SECRET=replace_with_endpoint_hmac_secret
SAFEPAY_BASIC_PLAN_ID=plan_replace_with_basic_plan_id
SAFEPAY_PRO_PLAN_ID=plan_replace_with_pro_plan_id
SAFEPAY_APP_URL=http://localhost:3000
DATABASE_URL=postgresql://...
```

### Optional (Webhook Rotation)
```bash
SAFEPAY_PREVIOUS_WEBHOOK_SECRET=replace_with_previous_endpoint_hmac_secret
```

---

## 🐛 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| "Safepay is not configured" | Check `.env.local` has all required vars, restart `pnpm dev` |
| "Invalid Safepay signature" | Webhook secret in `.env.local` doesn't match Safepay dashboard |
| Webhook not arriving | ngrok URL outdated in Safepay, or ngrok tunnel down. Restart ngrok and update endpoint URL |
| Can't access localhost from Safepay | ngrok not running. Run `ngrok http 3000` in new terminal |
| Database errors | Confirm migrations 0001 and 0002 both ran in order; inspect the Neon SQL error before retrying |

---

## 🚀 Going to Production

1. Create **Production** plans & API keys in Safepay
2. Update all `SAFEPAY_*` env vars on hosting platform
3. Set `SAFEPAY_APP_URL=https://yourdomain.com` (must be HTTPS)
4. Register **Production** webhook endpoint in Safepay
5. Test with real payment
6. Monitor Safepay webhook logs

---

## 📞 Support

- Safepay Docs: https://safepay-docs.netlify.app/
- Next.js Docs: https://nextjs.org/docs
- ngrok Docs: https://ngrok.com/docs
