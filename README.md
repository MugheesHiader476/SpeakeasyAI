# SpeakEasy AI

**Live demo:** [speakeasy-ai-ten.vercel.app](https://speakeasy-ai-ten.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs) ![Groq](https://img.shields.io/badge/Groq-Whisper-F55036) ![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599)

SpeakEasy turns uploaded audio and video recordings into transcripts and
structured blog articles. It uses Clerk for authentication, Groq for Whisper
transcription and article generation, private Vercel Blob storage for media
uploads, Safepay for recurring billing, and Neon PostgreSQL for billing state.

## Features

- Authenticated audio and video uploads up to 25 MB
- Private direct-to-Blob uploads that bypass Vercel's Function body limit
- Groq Whisper transcription and structured blog generation
- Basic and Pro recurring Safepay subscriptions
- Signed Safepay webhook verification and replay protection
- Persistent subscription state in Neon PostgreSQL
- Automatic deletion of uploaded recordings after processing

## Requirements

- Node.js 20 or newer
- pnpm 11
- Clerk application
- Groq API key
- Private Vercel Blob store
- Safepay account with two recurring plans
- Neon PostgreSQL database

## Environment configuration

Create `.env.local` in the project root. Never commit that file. Configure the
same variables in Vercel for deployed environments.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/

GROQ_API_KEY=
BLOB_STORE_ID=
BLOB_WEBHOOK_PUBLIC_KEY=

DATABASE_URL=

SAFEPAY_ENVIRONMENT=sandbox
SAFEPAY_PUBLIC_API_KEY=
SAFEPAY_SECRET_KEY=
SAFEPAY_WEBHOOK_SECRET=
SAFEPAY_PREVIOUS_WEBHOOK_SECRET=
SAFEPAY_BASIC_PLAN_ID=plan_
SAFEPAY_PRO_PLAN_ID=plan_
SAFEPAY_APP_URL=http://localhost:3000
```

`SAFEPAY_PREVIOUS_WEBHOOK_SECRET` is optional and only needed while rotating
the webhook secret. Keep all secrets server-only; never add `NEXT_PUBLIC_` to
Groq, Blob, database, or Safepay secret values.

For production, set `SAFEPAY_ENVIRONMENT=production` and make
`SAFEPAY_APP_URL` exactly match the public HTTPS origin used in the browser.
For example:

```dotenv
SAFEPAY_APP_URL=https://speakeasy-ai-ten.vercel.app
```

Validate configuration without printing secrets:

```bash
pnpm config:check
```

## Local development

```bash
pnpm install
pnpm db:migrate
pnpm db:check
pnpm db:smoke
pnpm dev
```

Open `http://localhost:3000` and sign in. The recording studio is available at
`/studio`, and subscription management is available at `/billing`.

## Private recording uploads

In the Vercel project, open **Storage**, create a **private Blob store**, and
connect it to this project for Production and Preview. Vercel supplies
`BLOB_STORE_ID`, `BLOB_WEBHOOK_PUBLIC_KEY`, and a short-lived OIDC credential to
deployed Functions. Long-lived read-write tokens are not required. Use
`vercel env pull` when you need the connected values for local development.

The server uses OIDC to issue a narrowly scoped upload URL that expires after
15 minutes. The browser uploads recordings directly to the private store.
SpeakEasy then checks that the blob belongs to the signed-in user, retrieves it
server-side, sends it to Groq for transcription, and deletes it after processing.

## Safepay billing setup

1. Create active Basic and Pro recurring plans in the Safepay sandbox.
2. Put their `plan_...` identifiers in `SAFEPAY_BASIC_PLAN_ID` and
   `SAFEPAY_PRO_PLAN_ID`.
3. Use the public API key, private API secret, and webhook secret from the same
   Safepay environment.
4. Apply both database migrations with `pnpm db:migrate`.
5. Register this webhook URL in Safepay using webhook version `2.0.0`:

   ```text
   https://YOUR_DOMAIN/api/webhooks/safepay
   ```

6. Subscribe it to these events:

   - `subscription.created`
   - `subscription.canceled`
   - `subscription.ended`
   - `subscription.paused`
   - `subscription.resumed`
   - `subscription.payment.succeeded`
   - `subscription.payment.failed`

7. Complete a sandbox checkout and confirm `/billing/success` becomes active
   after the signed webhook arrives.

Safepay webhooks—not browser redirects—control paid access. Sandbox and live
credentials, plans, endpoints, and webhook secrets must not be mixed.

## Verification

Before committing or deploying:

```bash
pnpm lint
pnpm build
pnpm config:check
pnpm db:check
pnpm db:smoke
```

## Deployment

1. Add every required environment variable to the Vercel project.
2. Connect the private Blob store and Neon database.
3. Confirm `SAFEPAY_APP_URL` matches the production domain exactly.
4. Register the production Safepay webhook separately from the sandbox one.
5. Deploy from `main` and test sign-in, transcription, checkout, webhook
   activation, billing status, and cancellation.

## Git workflow

```bash
git add .
git commit -m "Update SpeakEasy transcription and project setup"
git push origin main
```
