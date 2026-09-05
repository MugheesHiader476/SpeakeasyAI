# How Safepay Webhook Verification Works

## 🔐 Simple Explanation

Think of it like a **sealed letter** with a **wax seal**.

Safepay sends you a webhook (letter) with its content (payment data) and signs it with a secret key (wax seal). When you receive it, you verify the seal using the same secret key. If the seal is valid, you trust the content came from Safepay.

---

## 📬 The Webhook Journey

### 1. Safepay Creates the Event
You make a payment. Safepay creates an event:
```json
{
  "type": "subscription.payment.succeeded",
  "data": {
    "id": "sub_abc123",
    "status": "ACTIVE",
    "reference": "se_xxxxx"
  }
}
```

### 2. Safepay Signs the Event
Safepay and your server share an endpoint-specific secret, represented here as
`SAFEPAY_WEBHOOK_SECRET = "<endpoint-shared-secret>"`.

It computes:
```
HMAC-SHA512(
  raw_event_json,
  "<endpoint-shared-secret>"
) = "sha512=def456..."
```

### 3. Safepay Sends the Webhook
Safepay makes an HTTP POST to your endpoint:

```http
POST /api/webhooks/safepay HTTP/1.1
Host: your-domain.com
x-sfpy-signature: sha512=def456...
Content-Type: application/json

{
  "type": "subscription.payment.succeeded",
  "data": { ... }
}
```

Two things sent:
- ✅ Event body (JSON)
- ✅ Signature in header (`x-sfpy-signature`)

### 4. You Verify the Signature
Your code receives the same event and secret. It:

1. **Reads the raw body** (before JSON parsing):
   ```typescript
   const rawBody = await request.text();
   ```

2. **Computes the same HMAC-SHA512**:
   ```typescript
   const expectedHmac = crypto
     .createHmac('sha512', process.env.SAFEPAY_WEBHOOK_SECRET!)
     .update(rawBody)
     .digest('hex');
   ```

3. **Compares with Safepay's signature**:
   ```typescript
   // Expected: def456...
   // Received: def456... (from x-sfpy-signature header)
   if (expected === received) {
     // ✅ Signature valid! Event is from Safepay
     processEvent();
   } else {
     // ❌ Signature invalid! Could be attack
     return 400;
   }
   ```

### 5. Process the Event
Only after verification is successful:
```typescript
- Parse the JSON
- Look up user in database
- Update subscription status
- Return HTTP 200
```

---

## 🛡️ Why This Prevents Attacks

### Attack: Fake Webhook
Attacker sends: `POST /api/webhooks/safepay`
```json
{
  "type": "subscription.payment.succeeded",
  "data": {"reference": "se_xxx"}
}
```

**Your code:**
- Asks: "Is there an `x-sfpy-signature` header?"
- ❌ No signature
- ❌ Returns HTTP 400, doesn't process

✅ **Attack prevented**

### Attack: Modified Webhook
Attacker intercepts Safepay's webhook:
```json
{
  "type": "subscription.payment.succeeded",
  "data": {"reference": "se_abc"}  // Changed!
}
```

Still has the original signature `sha512=def456...`

**Your code:**
1. Reads the modified body
2. Computes HMAC-SHA512 on modified body
3. Gets `sha512=xyz789...` (different!)
4. Compares: `xyz789...` ≠ `def456...`
5. ❌ Returns HTTP 400

✅ **Attack prevented**

### Attack: Replay Attack
Attacker replays an old webhook 100 times:
```json
{
  "type": "subscription.payment.succeeded",
  "data": {"subscription_id": "sub_old"}
}
```

**Your code:**
1. ✅ Signature is valid (it's a real webhook)
2. **But:** Database has event deduplication
3. Checks: "Is this `subscription_id` already processed?"
4. Yes → Returns `{duplicate: true}`, doesn't update subscription
5. Second time: Same result, user not double-credited

✅ **Attack prevented**

---

## 🔄 The Code Flow in Your Project

### Step 1: Receive Request
**File:** [`app/api/webhooks/safepay/route.ts`](app/api/webhooks/safepay/route.ts)

```typescript
export async function POST(request: Request) {
  const rawBody = await request.text();  // Read raw body
  const signature = request.headers.get("x-sfpy-signature");  // Get signature
```

### Step 2: Verify Signature
**File:** [`lib/safepay/webhook.server.ts`](lib/safepay/webhook.server.ts)

```typescript
export function verifySafepayWebhookSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  if (!signature) return false;  // No signature = invalid

  const config = getSafepayConfig();  // Get SAFEPAY_WEBHOOK_SECRET
  
  // Compute what the signature SHOULD be
  const expectedHmac = createHmac('sha512', config.webhookSecret)
    .update(Buffer.from(rawBody, 'utf8'))
    .digest('hex');
  
  // Compare using timing-safe comparison (prevents timing attacks)
  return timingSafeEqual(receivedSignature, expectedHmac);
}
```

### Step 3: Parse & Process
```typescript
if (!verifySafepayWebhookSignature(rawBody, signature)) {
  return new Response("Invalid signature", { status: 400 });  // Stop here
}

const event = parseSafepayWebhook(rawBody);  // Now safe to parse JSON
const result = await recordSafepaySubscriptionEvent(event);  // Process event

return Response.json({
  received: true,
  duplicate: result.duplicate,  // Was this a retry?
  matched: result.matched,       // Did we find the matching checkout?
});
```

---

## ⚠️ Why "Raw Body" Matters

**WRONG:**
```typescript
const json = await request.json();
const bodyString = JSON.stringify(json);  // ❌ Different from original!
const hmac = crypto.createHmac('sha512', secret).update(bodyString).digest();
```

Why it fails:
- Original: `{"a":1,"b":2}`
- After JSON.parse + JSON.stringify: `{"b":2,"a":1}`  (different order!)
- HMAC doesn't match
- Signature verification fails

**CORRECT:**
```typescript
const rawBody = await request.text();  // ✅ Exact bytes from Safepay
const hmac = crypto.createHmac('sha512', secret).update(rawBody).digest();
```

Your code does this correctly! 👍

---

## 🔁 Event Deduplication

Safepay retries webhooks if it doesn't get HTTP 200. Your database prevents double-crediting:

```sql
CREATE TABLE billing_webhook_events (
  event_id TEXT PRIMARY KEY,  -- Unique per event
  ...
);

-- First delivery
INSERT INTO billing_webhook_events (event_id, ...)
VALUES ('evt_abc123', ...)
RETURNING event_id;
-- ✅ Inserted, subscription updated

-- Retry (same event_id)
INSERT INTO billing_webhook_events (event_id, ...)
VALUES ('evt_abc123', ...)  -- Duplicate!
ON CONFLICT (event_id) DO NOTHING;
-- ✅ Ignored, subscription NOT updated again
```

---

## 🧪 How to Test Signature Verification

### Manually Send a Webhook

```bash
#!/bin/bash

WEBHOOK_SECRET="replace_with_endpoint_hmac_secret"
BODY='{"type":"subscription.payment.succeeded","data":{"id":"sub_test"}}'

# Compute signature
SIGNATURE=$(echo -n "$BODY" | openssl dgst -sha512 -hmac "$WEBHOOK_SECRET" -hex | cut -d' ' -f2)

# Send webhook
curl -X POST http://localhost:3000/api/webhooks/safepay \
  -H "x-sfpy-signature: sha512=$SIGNATURE" \
  -H "Content-Type: application/json" \
  -d "$BODY"
```

Expected response:
```json
{
  "received": true,
  "duplicate": false,
  "matched": false
}
```

### Send Invalid Signature

```bash
curl -X POST http://localhost:3000/api/webhooks/safepay \
  -H "x-sfpy-signature: sha512=invalid" \
  -H "Content-Type: application/json" \
  -d '{"type":"test"}'
```

Expected response:
```
HTTP 400: Invalid Safepay signature
```

✅ Attack prevented!

---

## 📊 Summary

| Step | What Happens | Security |
|------|--------------|----------|
| 1. Safepay creates event | Generates `data` | ✅ Trusted (internal) |
| 2. Safepay computes HMAC | `HMAC-SHA512(data, secret)` | ✅ Only Safepay has secret |
| 3. Safepay sends webhook | Sends both `data` and `signature` | ✅ Cryptographically signed |
| 4. You read raw body | `await request.text()` | ✅ No JSON parsing yet |
| 5. You verify signature | Compare computed vs received | ✅ Only valid if signature matches |
| 6. You parse JSON | Only after verification | ✅ Safe to trust the data |
| 7. Database deduplicates | Check `event_id` uniqueness | ✅ Can't double-credit |

---

## 🎯 Key Takeaways

1. **Signature = Proof of Origin**
   - Only Safepay has the secret key
   - Signature proves message is from Safepay
   - Fake or modified webhooks fail verification

2. **Raw Body Matters**
   - Must compute HMAC on exact bytes received
   - Don't re-encode JSON (order might change)

3. **Timing-Safe Comparison**
   - Prevents "timing attacks" (attacker guesses signature byte by byte)
   - Your code uses `timingSafeEqual()`

4. **Event Deduplication**
   - Retries don't double-credit
   - Database `PRIMARY KEY (event_id)` prevents duplicates

5. **Only Trust Webhooks**
   - Browser redirects are ignored
   - Payment only confirmed when signed webhook arrives
   - Database is authoritative source

The verification code is implemented. Treat it as production-ready only after
validating a real signed sandbox delivery, replay handling, event matching, and
secret rotation.
