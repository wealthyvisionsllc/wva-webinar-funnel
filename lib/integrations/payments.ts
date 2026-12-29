import { createHmac, timingSafeEqual } from "node:crypto";
import { allowLivePayments, siteUrl } from "@/lib/env";
import { offer } from "@/config/app";

export function checkoutAvailability() {
  if (!allowLivePayments()) {
    return {
      enabled: false,
      reason:
        process.env.NODE_ENV === "production"
          ? "Checkout is disabled until a verified payment provider is configured."
          : "Development mode: live payments are disabled.",
    };
  }
  return { enabled: true, reason: null };
}

export function resolveCheckoutUrl(orderId: string) {
  const availability = checkoutAvailability();
  if (!availability.enabled) return null;
  const base = process.env.WHOP_CHECKOUT_URL || offer.checkoutUrl;
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("d2c", "1");
  url.searchParams.set("utm_content", orderId);
  return url.toString();
}

export function verifyWhopSignature(rawBody: string, signature: string | null) {
  const secret = process.env.WHOP_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  const left = Buffer.from(digest);
  const right = Buffer.from(signature.replace(/^sha256=/, ""));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function checkoutSuccessUrl() {
  return `${siteUrl()}/thank-you?purchase=confirming`;
}

export function checkoutCancelUrl() {
  return `${siteUrl()}/special-offer?checkout=canceled`;
}

export { offer };
