# SpeakEasy functionality analysis

## Implemented

- Clerk-backed authentication and protected billing actions
- Animated landing page with Basic and Pro checkout controls
- Server-side Safepay authorization and hosted subscription URL generation
- Safepay cancellation with a database lease to prevent duplicate requests
- Version 2.0.0 webhook signature verification, event validation, deduplication,
  and ordered subscription-state updates
- Neon billing migrations and status pages that treat verified webhook state as
  authoritative

The Safepay integration uses native `fetch` and WHATWG `URL`; it does not
initialize `@sfpy/node-sdk`.

## Not yet proven end to end

The code being present does not prove the external configuration works. The
currently configured sandbox private API secret received HTTP `401` from
Safepay and must be rotated or recopied. Both Neon migrations, webhook
registration, sandbox checkout, event matching, recurring-payment behavior, and
cancellation must be verified before production use.

No browser redirect grants paid access. Only a valid signed webhook can update
the stored subscription state.

Follow [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md) for the canonical
configuration and validation steps.

