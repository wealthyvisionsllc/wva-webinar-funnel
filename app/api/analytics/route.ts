import { trackingEvents } from "@/lib/analytics/events";
import { recordEvent } from "@/lib/db/repo";

// Recorded by the server after it verifies them. A browser must not be able to fake one.
const serverOnly = new Set([
  "webinar_registration_completed",
  "webinar_attendance_confirmed",
  "course_purchase_completed",
  "course_refunded",
  "application_completed",
  "strategy_call_booked",
  "mentorship_enrolled",
]);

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
  if (serverOnly.has(body.eventName)) {
    return Response.json({ error: "Server event only." }, { status: 403 });
  }
  await recordEvent({
    eventName: body.eventName,
    eventId: `client_${body.eventName}_${body.eventId || crypto.randomUUID()}`,
    anonymousSessionId: body.anonymousSessionId,
    metadata: body.metadata || null,
  });
  return Response.json({ ok: true });
}
