import { createHmac, timingSafeEqual } from "node:crypto";
import { allowLivePayments, siteUrl } from "@/lib/env";
import { offer } from "@/config/app";

const WHOP_API = "https://api.whop.com/api/v1";
const WHOP_API_VERSION = "2026-12-23";

export type CheckoutBuyer = {
  orderId: string;
  contactId: string;
  email: string;
  firstName?: string | null;
  phone?: string | null;
};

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

export function whopPlanId() {
  if (process.env.WHOP_PLAN_ID) return process.env.WHOP_PLAN_ID;
  const source = process.env.WHOP_CHECKOUT_URL || offer.checkoutUrl;
  return source.match(/plan_[A-Za-z0-9]+/)?.[0] || null;
}

function checkoutBaseUrl() {
  return process.env.WHOP_CHECKOUT_URL || offer.checkoutUrl;
}

function httpsSiteUrl() {
  const url = siteUrl();
  return url.startsWith("https://") ? url : null;
}

export function hostedCheckoutUrl(buyer: CheckoutBuyer) {
  const base = checkoutBaseUrl();
  if (!base) return null;
  const url = new URL(base);
  url.searchParams.set("d2c", "1");
  url.searchParams.set("utm_content", buyer.orderId);
  if (buyer.email) {
    url.searchParams.set("email", buyer.email);
    url.searchParams.set("email.disabled", "1");
  }
  if (buyer.firstName) url.searchParams.set("name", buyer.firstName);
  if (buyer.phone) url.searchParams.set("phone", buyer.phone);
  return url.toString();
}

async function whopFetch(path: string, init?: RequestInit) {
  const key = process.env.WHOP_API_KEY;
  if (!key) return null;
  const response = await fetch(`${WHOP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Api-Version-Date": WHOP_API_VERSION,
      ...(init?.headers || {}),
    },
  });
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: response.ok, status: response.status, body };
}

async function resolveWhopAccountId() {
  if (process.env.WHOP_ACCOUNT_ID) return process.env.WHOP_ACCOUNT_ID;

  const me = await whopFetch("/accounts/me");
  if (typeof me?.body?.id === "string" && me.body.id) return me.body.id;

  const list = await whopFetch("/accounts");
  const accounts = Array.isArray(list?.body?.data) ? list.body.data : [];
  const firstAccount = accounts.find((item) => item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string") as
    | { id: string }
    | undefined;
  if (firstAccount?.id) return firstAccount.id;

  const planId = whopPlanId();
  if (!planId) return null;
  const variant = await whopFetch(`/variants/${planId}`);
  const accountId =
    (typeof variant?.body?.account_id === "string" && variant.body.account_id) ||
    (typeof variant?.body?.company_id === "string" && variant.body.company_id) ||
    null;
  if (!accountId) {
    console.error("whop_account_lookup_failed", {
      meStatus: me?.status ?? null,
      listStatus: list?.status ?? null,
      variantStatus: variant?.status ?? null,
    });
  }
  return accountId;
}

async function createWhopCheckoutConfiguration(buyer: CheckoutBuyer) {
  const planId = whopPlanId();
  if (!process.env.WHOP_API_KEY) {
    console.error("whop_api_key_missing");
    return null;
  }
  const accountId = await resolveWhopAccountId();
  if (!planId || !accountId) return null;

  const redirectUrl = httpsSiteUrl() ? checkoutSuccessUrl() : null;
  const created = await whopFetch("/checkout_configurations", {
    method: "POST",
    headers: { "Idempotency-Key": buyer.orderId },
    body: JSON.stringify({
      account_id: accountId,
      variant_id: planId,
      mode: "payment",
      metadata: {
        orderId: buyer.orderId,
        contactId: buyer.contactId,
        order_id: buyer.orderId,
        contact_id: buyer.contactId,
      },
      ...(redirectUrl ? { redirect_url: redirectUrl } : {}),
    }),
  });

  const purchaseUrl = typeof created?.body?.purchase_url === "string" ? created.body.purchase_url : null;
  if (!created?.ok || !purchaseUrl) {
    const errorMessage =
      created?.body && typeof created.body.error === "object" && created.body.error && "message" in created.body.error
        ? String((created.body.error as { message?: unknown }).message || "")
        : null;
    console.error("whop_checkout_configuration_failed", {
      status: created?.status ?? null,
      error: errorMessage,
    });
    return null;
  }

  const url = new URL(purchaseUrl, "https://whop.com");
  if (buyer.email) {
    url.searchParams.set("email", buyer.email);
    url.searchParams.set("email.disabled", "1");
  }
  if (buyer.firstName) url.searchParams.set("name", buyer.firstName);
  if (buyer.phone) url.searchParams.set("phone", buyer.phone);
  return url.toString();
}

export async function createCheckoutUrl(buyer: CheckoutBuyer) {
  const availability = checkoutAvailability();
  if (!availability.enabled) return null;
  try {
    const configured = await createWhopCheckoutConfiguration(buyer);
    if (configured) return configured;
  } catch {
    // Fall back to the hosted plan checkout if the API is unavailable.
  }
  return hostedCheckoutUrl(buyer);
}

export function resolveCheckoutUrl(orderId: string) {
  return hostedCheckoutUrl({ orderId, contactId: "", email: "" });
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyWhopWebhook(
  rawBody: string,
  headers: Headers,
  options?: { nowMs?: number; maxAgeSeconds?: number },
) {
  const secret = process.env.WHOP_WEBHOOK_SECRET;
  if (!secret) return false;

  const webhookId = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatureHeader = headers.get("webhook-signature");
  if (webhookId && timestamp && signatureHeader) {
    const maxAge = options?.maxAgeSeconds ?? 300;
    const now = Math.floor((options?.nowMs ?? Date.now()) / 1000);
    const sentAt = Number(timestamp);
    if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > maxAge) return false;
    const digest = createHmac("sha256", secret).update(`${webhookId}.${timestamp}.${rawBody}`).digest("base64");
    return signatureHeader.split(" ").some((part) => {
      const [version, signature] = part.split(",", 2);
      return version === "v1" && Boolean(signature) && safeEqual(digest, signature);
    });
  }

  const legacy = headers.get("x-whop-signature") || headers.get("whop-signature");
  if (!legacy) return false;
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(digest, legacy.replace(/^sha256=/, ""));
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

export function whopProductId() {
  return process.env.WHOP_PRODUCT_ID || offer.whopProductId;
}

export function paymentBelongsToOffer(data: {
  variant_id?: string | null;
  plan_id?: string | null;
  plan?: { id?: string } | null;
  product_id?: string | null;
  product?: { id?: string | null } | null;
  metadata?: Record<string, unknown> | null;
  line_items?: Array<{ variant_id?: string | null; product_id?: string | null }> | null;
}) {
  const planId = whopPlanId();
  const productId = whopProductId();
  const ids = [
    data.variant_id,
    data.plan_id,
    data.plan?.id,
    data.product_id,
    data.product?.id,
    ...(data.line_items || []).flatMap((item) => [item.variant_id, item.product_id]),
  ].filter((value): value is string => Boolean(value));
  if (ids.some((id) => id === planId || id === productId)) return true;
  if (ids.length) return false;
  const metadata = data.metadata || {};
  return typeof metadata.orderId === "string" || typeof metadata.order_id === "string";
}

export { offer };
