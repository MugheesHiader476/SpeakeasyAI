import "server-only";

import { getSafepayConfig } from "@/lib/safepay/config.server";

export function isTrustedSafepayActionOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) return false;

  const expectedOrigin = new URL(getSafepayConfig().appUrl).origin;

  try {
    return new URL(origin).origin === expectedOrigin;
  } catch {
    return false;
  }
}
