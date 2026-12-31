import { offer } from "@/config/app";

export const officialSiteUrl = "https://live.wealthyvisions.com";
export const officialSiteHost = "live.wealthyvisions.com";

export function isProduction() {
  return process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
}

export function isDevelopmentRuntime() {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_ADAPTERS === "true";
}

function configuredSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
}

export function siteUrl() {
  if (process.env.VERCEL_ENV === "production") return officialSiteUrl;
  return configuredSiteUrl() || "http://localhost:3000";
}

export function isAllowedRequestOrigin(originHeader: string | null, requestUrl: string) {
  if (!originHeader) return true;
  try {
    const originHost = new URL(originHeader).host;
    const requestHost = new URL(requestUrl).host;
    if (originHost === requestHost) return true;
    if (originHost === officialSiteHost) return true;
    return false;
  } catch {
    return false;
  }
}

export function hasSupabase() {
  return Boolean(
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
  );
}

export function allowLiveCrm() {
  return process.env.ALLOW_LIVE_CRM !== "false";
}

export function allowLivePayments() {
  return process.env.ALLOW_LIVE_PAYMENTS === "true" && Boolean(process.env.WHOP_CHECKOUT_URL || offer.checkoutUrl);
}

export function allowLiveEmail() {
  return false;
}

export function cronSecret() {
  return process.env.CRON_SECRET || "";
}

export function appSecret() {
  return process.env.APP_SECRET || process.env.ADMIN_SESSION_SECRET || "dev-only-wva-webinar-secret-change-me";
}
