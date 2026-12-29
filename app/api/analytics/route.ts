import { trackingEvents } from "@/lib/analytics/events";
import { recordEvent } from "@/lib/db/repo";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    eventName?: string;
    eventId?: string;
    anonymousSessionId?: string;
    metadata?: Record<string, unknown>;
  };
  if (!body.eventName || !trackingEvents.includes(body.eventName as (typeof trackingEvents)[number])) {
    return Response.json({ error: "Unknown event." }, { status: 400 });
  }
  await recordEvent({
    eventName: body.eventName,
    eventId: body.eventId || `${body.eventName}_${crypto.randomUUID()}`,
    anonymousSessionId: body.anonymousSessionId,
    metadata: body.metadata || null,
  });
  return Response.json({ ok: true });
}
