export const billingPlanKeys = ["basic", "pro"] as const;

export type BillingPlanKey = (typeof billingPlanKeys)[number];

export const billingPlans = {
  basic: {
    name: "Basic",
    description: "A steady recording-to-publishing workflow.",
    safepayPlanEnv: "SAFEPAY_BASIC_PLAN_ID",
  },
  pro: {
    name: "Pro",
    description: "More capacity and priority processing for frequent creators.",
    safepayPlanEnv: "SAFEPAY_PRO_PLAN_ID",
  },
} as const satisfies Record<
  BillingPlanKey,
  { name: string; description: string; safepayPlanEnv: string }
>;

export function isBillingPlanKey(value: unknown): value is BillingPlanKey {
  return (
    typeof value === "string" &&
    (billingPlanKeys as readonly string[]).includes(value)
  );
}
