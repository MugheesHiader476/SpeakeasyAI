# SpeakEasy verification overview

This file intentionally contains no environment-specific credentials or
infrastructure identifiers.

| Area | Implementation | External verification still required |
|---|---|---|
| Landing page and Clerk UI | Implemented | Use production Clerk keys before deployment |
| Safepay checkout | Implemented with native server-side HTTPS | Replace the sandbox private API secret currently rejected with HTTP 401, restart, and complete a sandbox checkout |
| Billing database | Migrations are present | Confirm migrations 0001 and 0002 have both run in Neon |
| Safepay webhook | Signature verification and event handling are implemented | Register the version 2.0.0 endpoint and confirm a signed event is stored as `matched` |
| Cancellation | Provider call and webhook-confirmed state flow are implemented | Test against a real sandbox subscription |
| Production readiness | Not yet claimed | Complete sandbox end-to-end testing, rotate exposed credentials, and configure live-only values |

The application no longer initializes `@sfpy/node-sdk`; it uses the native
Safepay transport in `lib/safepay/client.server.ts`.

See [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md) for the authoritative setup
and test procedure.

