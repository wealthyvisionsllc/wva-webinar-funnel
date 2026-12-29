import { getAdminDb } from "@/lib/db/client";
import { getContactByEmail, markOrderPaid, recordEvent, updateRegistration } from "@/lib/db/repo";
import { recordWebinarContact } from "@/lib/integrations/activecampaign";
import { verifyWhopSignature } from "@/lib/integrations/payments";
import { offer } from "@/config/app";

export async function POST(request: Request) {
  const raw = await request.text();
  const valid = verifyWhopSignature(raw, {
    id: request.headers.get("webhook-id"),
    timestamp: request.headers.get("webhook-timestamp"),
    signature: request.headers.get("webhook-signature"),
    legacy: request.headers.get("x-whop-signature") || request.headers.get("whop-signature"),
  });
  if (!valid) return Response.json({ error: "Invalid signature." }, { status: 401 });

  const payload = JSON.parse(raw) as {
    id?: string;
    type?: string;
    data?: {
      id?: string;
      customer_email?: string;
      email?: string;
      user?: { email?: string };
      metadata?: { orderId?: string; contactId?: string };
      product_id?: string;
    };
  };
  const eventId = payload.id || payload.data?.id || request.headers.get("webhook-id");
  if (!eventId) return Response.json({ error: "Missing event id." }, { status: 400 });

  const db = getAdminDb();
  const { error } = await db.from("integration_events").insert({
    provider: "whop",
    provider_event_id: eventId,
    event_type: payload.type || "unknown",
    processing_status: "received",
  });
  if (error?.code === "23505") return Response.json({ ok: true, duplicate: true });

  try {
    if (payload.type?.includes("payment") || payload.type?.includes("membership")) {
      const providerOrderId = payload.data?.id || eventId;
      const email = payload.data?.customer_email || payload.data?.user?.email || payload.data?.email;
      const contact = payload.data?.metadata?.contactId
        ? null
        : email
          ? await getContactByEmail(email)
          : null;
      const order = await markOrderPaid({
        provider: "whop",
        providerOrderId,
        contactId: payload.data?.metadata?.contactId || contact?.id,
      });
      if (order.webinarRegistrationId) {
        await updateRegistration(order.webinarRegistrationId, { special_offer_status: "purchased" });
      }
      await recordEvent({
        eventName: "course_purchase_completed",
        eventId: `purchase_${providerOrderId}`,
        contactId: order.contactId,
      });
      const buyer = contact || (await getContactByEmail(email || ""));
      if (buyer) {
        await recordWebinarContact({
          email: buyer.email,
          subscribe: false,
          tags: ["purchase:basics"],
        }).catch(() => undefined);
      }
    }
    await db
      .from("integration_events")
      .update({ processing_status: "processed", processed_at: new Date().toISOString() })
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
