import { getAdminDb } from "@/lib/db/client";
import { applyRefund, getContactById, markOrderPaid, recordEvent } from "@/lib/db/repo";
import { AC_TAGS, recordWebinarContact } from "@/lib/integrations/activecampaign";
import { paymentBelongsToOffer, verifyWhopWebhook } from "@/lib/integrations/payments";
import { parseRefund, type RefundData } from "@/lib/integrations/whop-events";
import { offer } from "@/config/app";

type PaymentData = {
  id?: string;
  variant_id?: string | null;
  plan_id?: string | null;
  plan?: { id?: string } | null;
  product_id?: string | null;
  product?: { id?: string | null } | null;
  customer_email?: string | null;
  metadata?: {
    orderId?: string;
    contactId?: string;
    order_id?: string;
    contact_id?: string;
  } | null;
  user?: { email?: string | null } | null;
  line_items?: Array<{ variant_id?: string | null; product_id?: string | null }> | null;
};

function metadataValue(metadata: PaymentData["metadata"], keys: string[]) {
  if (!metadata) return undefined;
  for (const key of keys) {
    const value = metadata[key as keyof typeof metadata];
    if (typeof value === "string" && value) return value;
  }
  return undefined;
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWhopWebhook(raw, request.headers)) {
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }

  const payload = JSON.parse(raw) as {
    id?: string;
    type?: string;
    data?: PaymentData & RefundData;
  };
  const eventId = request.headers.get("webhook-id") || payload.id || payload.data?.id;
  if (!eventId) return Response.json({ error: "Missing event id." }, { status: 400 });

  const db = getAdminDb();
  const { data: existing } = await db
    .from("integration_events")
    .select("processing_status")
    .eq("provider", "whop")
    .eq("provider_event_id", eventId)
    .maybeSingle();
  if (existing?.processing_status === "processed") {
    return Response.json({ ok: true, duplicate: true });
  }
  if (!existing) {
    const { error } = await db.from("integration_events").insert({
      provider: "whop",
      provider_event_id: eventId,
      event_type: payload.type || "unknown",
      processing_status: "received",
    });
    if (error?.code === "23505") {
      return Response.json({ ok: true, duplicate: true });
    }
  }

  try {
    const paidEvent = payload.type === "payment.succeeded" || payload.type === "membership.activated";
    if (paidEvent && payload.data && paymentBelongsToOffer(payload.data)) {
      const providerOrderId = payload.data.id || eventId;
      const contactId = metadataValue(payload.data.metadata, ["contactId", "contact_id"]);
      const orderId = metadataValue(payload.data.metadata, ["orderId", "order_id"]);
      const email = payload.data.customer_email || payload.data.user?.email || undefined;
      const order = await markOrderPaid({
        provider: "whop",
        providerOrderId,
        orderId,
        contactId,
        email,
      });
      await recordEvent({
        eventName: "course_purchase_completed",
        eventId: `purchase_${order.id}`,
        contactId: order.contactId,
      });
      const buyer = order.paymentStatus === "refunded" ? null : await getContactById(order.contactId);
      if (buyer) {
        await recordWebinarContact({
          email: buyer.email,
          subscribe: false,
          tags: [AC_TAGS.purchasePlaybook],
        }).catch(() => undefined);
      }
    }
    if ((payload.type === "refund.created" || payload.type === "refund.updated") && payload.data) {
      const refund = parseRefund(payload.data);
      // Without a payment there is nothing to match, and a retry would not add one.
      if (!refund) console.error("whop_refund_unmatched", { eventId });
      else if (refund.succeeded) await applyRefund("whop", refund);
    }
    await db
      .from("integration_events")
      .update({ processing_status: "processed", processed_at: new Date().toISOString(), failure_reason: null })
      .eq("provider", "whop")
      .eq("provider_event_id", eventId);
    return Response.json({ ok: true, product: offer.productId });
  } catch (err) {
    await db
      .from("integration_events")
      .update({
        processing_status: "failed",
        failure_reason: err instanceof Error ? err.message : "unknown",
      })
      .eq("provider", "whop")
      .eq("provider_event_id", eventId);
    return Response.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
