# SpeakEasy project status

The application code includes Clerk authentication, the animated landing page,
Safepay subscription checkout/cancellation routes, signed webhook processing,
and Neon-backed billing state.

## Current validation state

- The development app starts and the landing/billing routes load.
- The Safepay client uses native server-side HTTPS requests; the deprecated
  `@sfpy/node-sdk` package is no longer used.
- The configured Safepay sandbox private API secret was rejected by Safepay
  with HTTP `401`. Rotate or recopy the **Private API Secret** from the
  matching sandbox dashboard, update `SAFEPAY_SECRET_KEY` in `.env.local`,
  and restart `pnpm dev`.
- Ensure both database migrations have been applied in order:
  `db/migrations/0001_safepay_billing.sql`, then
  `db/migrations/0002_safepay_billing_compatibility.sql`.
- Register and test the version `2.0.0` webhook before treating billing as
  production-ready.

No credential values, key prefixes, database hostnames, or connection strings
belong in a status document. Keep them only in `.env.local` or the deployment
platform's secret store.

Use [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md) as the canonical Safepay
setup guide.

