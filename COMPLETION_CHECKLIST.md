# SpeakEasy completion checklist

## Implemented in code

- [x] Clerk sign-in/sign-up integration
- [x] Interactive landing page and pricing controls
- [x] Safepay checkout, status, cancellation, and webhook routes
- [x] Native Safepay server client (no `@sfpy/node-sdk` dependency)
- [x] Server-only secret handling and origin checks
- [x] HMAC-SHA512 webhook verification with timing-safe comparison
- [x] Webhook deduplication and database-backed subscription state
- [x] Billing migrations 0001 and 0002

## Required environment and provider checks

- [ ] Rotate or recopy the matching sandbox **Private API Secret** and set it as
      `SAFEPAY_SECRET_KEY`; the previously configured value received HTTP 401
- [ ] Confirm the public API key, private API secret, webhook secret, and plan
      IDs all come from the same Safepay environment
- [ ] Restart `pnpm dev` after changing `.env.local`
- [ ] Apply `db/migrations/0001_safepay_billing.sql`
- [ ] Apply `db/migrations/0002_safepay_billing_compatibility.sql`
- [ ] Register the version 2.0.0 webhook endpoint
- [ ] Complete Basic and Pro sandbox checkouts
- [ ] Confirm signed subscription events are recorded as `matched`
- [ ] Test cancellation and recurring-payment failure handling
- [ ] Rotate any credentials that were previously pasted into chat, examples,
      screenshots, or generated reports

## Production gate

Do not mark the billing flow production-ready until every provider/database
check above passes with live credentials stored only in the deployment secret
manager.

Canonical instructions: [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md).

