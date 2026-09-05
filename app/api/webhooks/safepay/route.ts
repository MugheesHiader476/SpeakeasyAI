import { ZodError } from "zod";

import { recordSafepaySubscriptionEvent } from "@/lib/db/billing.server";
import { SafepayConfigurationError } from "@/lib/safepay/config.server";
import {
  parseSafepayWebhook,
  SafepayWebhookPayloadError,
  verifySafepayWebhookSignature,
} from "@/lib/safepay/webhook.server";

export const runtime = "nodejs";

const maximumWebhookBytes = 256_000;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);

  if (Number.isFinite(contentLength) && contentLength > maximumWebhookBytes) {
    return new Response("Payload too large", { status: 413 });
  }

  const rawBody = await request.text();

  if (Buffer.byteLength(rawBody, "utf8") > maximumWebhookBytes) {
    return new Response("Payload too large", { status: 413 });
  }

  try {
    const signature = request.headers.get("x-sfpy-signature");

    if (!verifySafepayWebhookSignature(rawBody, signature)) {
      return new Response("Invalid Safepay signature", { status: 400 });
    }

    const event = parseSafepayWebhook(rawBody);
    const result = await recordSafepaySubscriptionEvent(event);

    return Response.json({
      received: true,
      duplicate: result.duplicate,
      matched: result.matched,
    });
  } catch (error) {
    if (
      error instanceof ZodError ||
      error instanceof SyntaxError ||
      error instanceof SafepayWebhookPayloadError
    ) {
      return new Response("Invalid Safepay payload", { status: 400 });
    }

    if (error instanceof SafepayConfigurationError) {
      return new Response("Safepay is not configured", { status: 503 });
    }

    console.error("Safepay webhook processing failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });

    return new Response("Webhook processing failed", { status: 500 });
  }
}
