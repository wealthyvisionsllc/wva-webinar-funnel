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
  const base = process.env.WHOP_CHECKOUT_URL;
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("d2c", "1");
  url.searchParams.set("utm_content", orderId);
  return url.toString();
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWhopSignature(
  rawBody: string,
  headers: { id?: string | null; timestamp?: string | null; signature?: string | null; legacy?: string | null },
) {
  const secret = process.env.WHOP_WEBHOOK_SECRET;
  if (!secret) return false;
  if (headers.id && headers.timestamp && headers.signature) {
    if (Math.abs(Date.now() / 1000 - Number(headers.timestamp)) > 300) return false;
    const expected = createHmac("sha256", secret).update(`${headers.id}.${headers.timestamp}.${rawBody}`).digest("base64");
    return headers.signature.split(" ").some((part) => safeEqual(expected, part.startsWith("v1,") ? part.slice(3) : part));
  }
  if (!headers.legacy) return false;
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(digest, headers.legacy.replace(/^sha256=/, ""));
}

export function verifyZoomSignature(raw: string, signature: string | null, timestamp: string | null, secret: string) {
  if (!signature || !timestamp || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = `v0=${createHmac("sha256", secret).update(`v0:${timestamp}:${raw}`).digest("hex")}`;
  return safeEqual(expected, signature);
}

export function zoomValidationResponse(plainToken: string, secret: string) {
  return {
    plainToken,
    encryptedToken: createHmac("sha256", secret).update(plainToken).digest("hex"),
  };
}

export function checkoutSuccessUrl() {
  return `${siteUrl()}/thank-you?purchase=confirming`;
}

export function checkoutCancelUrl() {
  return `${siteUrl()}/special-offer?checkout=canceled`;
}

export { offer };
