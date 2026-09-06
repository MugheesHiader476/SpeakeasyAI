import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const requiredVariables = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "SAFEPAY_PUBLIC_API_KEY",
  "SAFEPAY_SECRET_KEY",
  "SAFEPAY_WEBHOOK_SECRET",
  "SAFEPAY_BASIC_PLAN_ID",
  "SAFEPAY_PRO_PLAN_ID",
  "SAFEPAY_APP_URL",
  "DATABASE_URL",
  "GROQ_API_KEY",
  "BLOB_STORE_ID",
  "BLOB_WEBHOOK_PUBLIC_KEY",
];

const errors = [];
const values = new Map(
  requiredVariables.map((name) => [name, process.env[name]?.trim() ?? ""]),
);

for (const [name, value] of values) {
  if (!value) errors.push(`${name} is missing`);
  if (/replace|example|your[_-]/i.test(value)) {
    errors.push(`${name} still contains a placeholder value`);
  }
}

const environment = process.env.SAFEPAY_ENVIRONMENT?.trim() || "sandbox";
if (!new Set(["sandbox", "production"]).has(environment)) {
  errors.push("SAFEPAY_ENVIRONMENT must be sandbox or production");
}

for (const name of ["SAFEPAY_BASIC_PLAN_ID", "SAFEPAY_PRO_PLAN_ID"]) {
  const value = values.get(name);
  if (value && !value.startsWith("plan_")) errors.push(`${name} must start with plan_`);
}

if (values.get("SAFEPAY_BASIC_PLAN_ID") === values.get("SAFEPAY_PRO_PLAN_ID")) {
  errors.push("Basic and Pro must use different Safepay plan IDs");
}

for (const name of [
  "NEXT_PUBLIC_CLERK_SECRET_KEY",
  "NEXT_PUBLIC_DATABASE_URL",
  "NEXT_PUBLIC_SAFEPAY_SECRET_KEY",
  "NEXT_PUBLIC_SAFEPAY_WEBHOOK_SECRET",
  "NEXT_PUBLIC_GROQ_API_KEY",
]) {
  if (process.env[name]?.trim()) errors.push(`${name} must not be exposed publicly`);
}

try {
  const appUrl = new URL(values.get("SAFEPAY_APP_URL"));
  if (environment === "production" && appUrl.protocol !== "https:") {
    errors.push("SAFEPAY_APP_URL must use HTTPS in production");
  }
} catch {
  if (values.get("SAFEPAY_APP_URL")) errors.push("SAFEPAY_APP_URL is invalid");
}

try {
  const databaseUrl = new URL(values.get("DATABASE_URL"));
  if (!new Set(["postgres:", "postgresql:"]).has(databaseUrl.protocol)) {
    errors.push("DATABASE_URL must be a PostgreSQL connection URL");
  }
} catch {
  if (values.get("DATABASE_URL")) errors.push("DATABASE_URL is invalid");
}

if (errors.length > 0) {
  console.error("Configuration check failed:");
  for (const error of errors) console.error(`- ${error}`);
  console.error("See README.md for every required variable name.");
  process.exit(1);
}

console.log("Configuration check passed: all required values are present and valid.");
console.log("Secret values were not displayed.");
