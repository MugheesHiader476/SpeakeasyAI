import "server-only";

import { z } from "zod";

import type { BillingPlanKey } from "@/lib/billing/plans";
import {
  getSafepayConfig,
  getSafepayPlanId,
} from "@/lib/safepay/config.server";

type SafepayOperation = "authorization" | "cancellation";

export class SafepayApiError extends Error {
  constructor(
    message: string,
    readonly operation: SafepayOperation,
    readonly providerStatus: number | null,
    readonly providerCode: string | null,
  ) {
    super(message);
    this.name = "SafepayApiError";
  }

  get isCredentialError(): boolean {
    return this.providerStatus === 401 || this.providerStatus === 403;
  }
}

const authorizationResponseSchema = z.object({
  data: z.string().min(1),
});

const subscriptionIdPattern = /^sub_[A-Za-z0-9-]+$/;
const safepayRequestTimeoutMs = 15_000;

function getSafepayOrigins(): {
  api: string;
  checkout: string;
} {
  const { environment } = getSafepayConfig();

  return environment === "production"
    ? {
        api: "https://api.getsafepay.com",
        checkout: "https://getsafepay.com",
      }
    : {
        api: "https://sandbox.api.getsafepay.com",
        checkout: "https://sandbox.api.getsafepay.com",
      };
}

function getProviderErrorCode(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  const nestedError =
    record.error &&
    typeof record.error === "object" &&
    !Array.isArray(record.error)
      ? (record.error as Record<string, unknown>)
      : null;
  const value = nestedError?.code ?? record.code ?? record.error_code;

  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }

  const normalized = String(value).trim();

  return /^[A-Za-z0-9._:-]+$/.test(normalized)
    ? normalized.slice(0, 100)
    : "unrecognized_error";
}

async function requestSafepay(
  url: URL,
  operation: SafepayOperation,
): Promise<unknown> {
  const config = getSafepayConfig();
  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-SFPY-MERCHANT-SECRET": config.secretKey,
      },
      body: "{}",
      cache: "no-store",
      // Never forward the merchant secret to a redirect target. Safepay's API
      // endpoints are expected to answer directly.
      redirect: "error",
      signal: AbortSignal.timeout(safepayRequestTimeoutMs),
    });
  } catch {
    throw new SafepayApiError(
      "Safepay could not be reached.",
      operation,
      null,
      "network_error",
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new SafepayApiError(
      response.status === 401 || response.status === 403
        ? "Safepay rejected the configured private API secret."
        : "Safepay rejected the API request.",
      operation,
      response.status,
      getProviderErrorCode(payload),
    );
  }

  return payload;
}

async function createSafepayAuthorizationToken(): Promise<string> {
  const { api } = getSafepayOrigins();
  const payload = await requestSafepay(
    new URL("/client/passport/v1/token", api),
    "authorization",
  );
  const parsed = authorizationResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new SafepayApiError(
      "Safepay returned an invalid authorization response.",
      "authorization",
      502,
      "invalid_response",
    );
  }

  return parsed.data.data;
}

function assertHostedSafepayUrl(value: URL): string {
  const config = getSafepayConfig();
  const allowedHost =
    config.environment === "production"
      ? "getsafepay.com"
      : "sandbox.api.getsafepay.com";

  if (value.protocol !== "https:" || value.hostname !== allowedHost) {
    throw new SafepayApiError(
      "Safepay returned an unexpected checkout destination.",
      "authorization",
      null,
      "invalid_checkout_url",
    );
  }

  return value.toString();
}

export async function createSafepaySubscriptionCheckout(input: {
  plan: BillingPlanKey;
  reference: string;
}): Promise<string> {
  const config = getSafepayConfig();
  const { checkout } = getSafepayOrigins();
  const successUrl = new URL("/billing/success", config.appUrl);
  const cancelUrl = new URL("/billing/cancelled", config.appUrl);

  successUrl.searchParams.set("reference", input.reference);
  cancelUrl.searchParams.set("reference", input.reference);

  const authToken = await createSafepayAuthorizationToken();
  const checkoutUrl = new URL("/checkout/subscribe", checkout);

  checkoutUrl.searchParams.set("plan_id", getSafepayPlanId(input.plan));
  checkoutUrl.searchParams.set("auth_token", authToken);
  checkoutUrl.searchParams.set("env", config.environment);
  checkoutUrl.searchParams.set("cancel_url", cancelUrl.toString());
  checkoutUrl.searchParams.set("redirect_url", successUrl.toString());
  checkoutUrl.searchParams.set("reference", input.reference);

  return assertHostedSafepayUrl(checkoutUrl);
}

export async function cancelSafepaySubscription(
  subscriptionId: string,
): Promise<void> {
  if (!subscriptionIdPattern.test(subscriptionId)) {
    throw new SafepayApiError(
      "The Safepay subscription id is invalid.",
      "cancellation",
      null,
      "invalid_subscription_id",
    );
  }

  const { api } = getSafepayOrigins();
  const path = `/client/subscriptions/v1/${encodeURIComponent(subscriptionId)}/cancel`;

  await requestSafepay(new URL(path, api), "cancellation");
}
