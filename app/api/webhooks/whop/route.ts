import { getAdminDb } from "@/lib/db/client";
import { markOrderPaid, recordEvent } from "@/lib/db/repo";
import { verifyWhopSignature } from "@/lib/integrations/payments";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-whop-signature") || request.headers.get("whop-signature");
  if (!verifyWhopSignature(raw, signature)) {
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }

  const payload = JSON.parse(raw) as {
    id?: string;
    type?: string;
    data?: { id?: string; metadata?: { orderId?: string; contactId?: string } };
  };
  const eventId = payload.id || payload.data?.id;
  if (!eventId) return Response.json({ error: "Missing event id." }, { status: 400 });

  const db = getAdminDb();
  const { error } = await db.from("integration_events").insert({
    provider: "whop",
    provider_event_id: eventId,
    event_type: payload.type || "unknown",
    processing_status: "received",
  });
  if (error?.code === "23505") {
    return Response.json({ ok: true, duplicate: true });
  }

  try {
    if (payload.type?.includes("payment") || payload.type?.includes("membership")) {
      const providerOrderId = payload.data?.id || eventId;
      await markOrderPaid({
        provider: "whop",
        providerOrderId,
        contactId: payload.data?.metadata?.contactId,
      });
      await recordEvent({
        eventName: "course_purchase_completed",
        eventId: `purchase_${providerOrderId}`,
        contactId: payload.data?.metadata?.contactId,
      });
    }
    await db
      .from("integration_events")
      .update({ processing_status: "processed", processed_at: new Date().toISOString() })
      .eq("provider", "whop")
      .eq("provider_event_id", eventId);
    return Response.json({ ok: true });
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
