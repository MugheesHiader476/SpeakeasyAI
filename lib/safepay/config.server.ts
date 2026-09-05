import "server-only";

import { z } from "zod";

import {
  billingPlans,
  type BillingPlanKey,
} from "@/lib/billing/plans";

const safepayConfigSchema = z.object({
  environment: z.enum(["sandbox", "production"]),
  publicApiKey: z.string().trim().min(1),
  secretKey: z.string().trim().min(1),
  webhookSecret: z.string().trim().min(1),
  previousWebhookSecret: z.string().trim().min(1).optional(),
  appUrl: z.url(),
  basicPlanId: z.string().trim().startsWith("plan_"),
  proPlanId: z.string().trim().startsWith("plan_"),
});

export type SafepayEnvironment = z.infer<
  typeof safepayConfigSchema
>["environment"];

export type SafepayConfig = z.infer<typeof safepayConfigSchema>;

export class SafepayConfigurationError extends Error {
  constructor(message = "Safepay is not configured yet.") {
    super(message);
    this.name = "SafepayConfigurationError";
  }
}

let cachedConfig: SafepayConfig | undefined;

export function getSafepayConfig(): SafepayConfig {
  if (cachedConfig) return cachedConfig;

  const parsed = safepayConfigSchema.safeParse({
    environment: process.env.SAFEPAY_ENVIRONMENT ?? "sandbox",
    publicApiKey: process.env.SAFEPAY_PUBLIC_API_KEY,
    secretKey: process.env.SAFEPAY_SECRET_KEY,
    webhookSecret: process.env.SAFEPAY_WEBHOOK_SECRET,
    previousWebhookSecret:
      process.env.SAFEPAY_PREVIOUS_WEBHOOK_SECRET || undefined,
    appUrl: process.env.SAFEPAY_APP_URL ?? "http://localhost:3000",
    basicPlanId: process.env.SAFEPAY_BASIC_PLAN_ID,
    proPlanId: process.env.SAFEPAY_PRO_PLAN_ID,
  });

  if (!parsed.success) {
    const fields = parsed.error.issues
      .map((issue) => issue.path.join("."))
      .filter(Boolean)
      .join(", ");

    throw new SafepayConfigurationError(
      fields
        ? `Safepay configuration is missing or invalid: ${fields}.`
        : undefined,
    );
  }

  const appUrl = new URL(parsed.data.appUrl);

  if (
    parsed.data.environment === "production" &&
    appUrl.protocol !== "https:"
  ) {
    throw new SafepayConfigurationError(
      "SAFEPAY_APP_URL must use HTTPS in production.",
    );
  }

  cachedConfig = {
    ...parsed.data,
    appUrl: appUrl.origin,
  };

  return cachedConfig;
}

export function getSafepayPlanId(plan: BillingPlanKey): string {
  const config = getSafepayConfig();

  return plan === "basic" ? config.basicPlanId : config.proPlanId;
}

export function getPlanFromSafepayId(
  planId: string,
): BillingPlanKey | null {
  const config = getSafepayConfig();

  if (planId === config.basicPlanId) return "basic";
  if (planId === config.proPlanId) return "pro";

  return null;
}

export function getSafepayPlanEnvironmentName(
  plan: BillingPlanKey,
): string {
  return billingPlans[plan].safepayPlanEnv;
}
