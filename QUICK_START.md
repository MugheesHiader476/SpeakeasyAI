# SpeakEasy quick start

Use [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md) for the canonical Safepay
instructions. This page is the short operational sequence.

1. Add the names from `.env.example` to `.env.local`. Copy the Safepay
   **Public API Key**, **Private API Secret**, endpoint webhook secret, and both
   plan IDs from the same sandbox environment. Never put private values behind
   a `NEXT_PUBLIC_` prefix.
2. The previously configured sandbox private secret was rejected with HTTP
   `401`. Rotate or recopy it in **Safepay Dashboard → Developers → API**, set
   it as `SAFEPAY_SECRET_KEY`, and restart the app.
3. Apply and verify the Neon migrations:

   ```bash
   pnpm config:check
   pnpm db:migrate
   pnpm db:check
   ```

4. Start one development server:

   ```bash
   pnpm dev
   ```

5. Expose the local app through an HTTPS tunnel and register
   `https://YOUR_TUNNEL/api/webhooks/safepay` as a Safepay version `2.0.0`
   endpoint. Put the endpoint's exact shared secret in
   `SAFEPAY_WEBHOOK_SECRET`, then restart the server.
6. Complete a sandbox checkout. A browser redirect is not payment proof; wait
   for the signed webhook and confirm the database event has
   `processing_state = 'matched'`.

Do not paste real keys, database URLs, or infrastructure hostnames into
documentation or chat.
