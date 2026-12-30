import { offer } from "@/config/app";
import { databaseConfig, isolatedTest, liveProviderEnabled } from "@/lib/runtime-scope";

export function isProduction() {
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
}

export function isDevelopmentRuntime() {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_ADAPTERS === "true";
}

export function siteUrl() {
  if (isolatedTest()) return process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export function hasSupabase() {
  const { url, key } = databaseConfig();
  return Boolean(url && key);
}

export function allowLivePayments() {
  return liveProviderEnabled("ALLOW_LIVE_PAYMENTS") && Boolean(process.env.WHOP_CHECKOUT_URL || offer.checkoutUrl);
}

export function allowLiveEmail() {
  return liveProviderEnabled("ALLOW_LIVE_EMAIL");
}

export function cronSecret() {
  return process.env.CRON_SECRET || "";
}

export function appSecret() {
  const secret = isolatedTest() ? process.env.WVA_TEST_APP_SECRET : process.env.APP_SECRET || process.env.ADMIN_SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") throw new Error("Application signing secret is not configured");
  return secret || "dev-only-wva-webinar-secret-change-me";
}
