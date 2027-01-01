import { AC_TAGS, OUTCOME_TAGS, recordWebinarContact } from "@/lib/integrations/activecampaign";
import {
  claimEvent,
  closeOpenAttendanceInterval,
  findRegistrationForZoom,
  findSessionByZoom,
  getContactById,
  getSession,
  hasApplied,
  listAttendanceIntervals,
  listRegistrationsForSession,
  recordAttendanceInterval,
  releaseEvent,
  updateRegistration,
  updateSession,
} from "@/lib/db/repo";
import { zoomMeetingId } from "@/lib/integrations/zoom";
import { normalizeEmail } from "@/lib/identity";
import { publishReadyReplays } from "@/lib/zoom/replay";

type ZoomBody = {
  event?: string;
  event_ts?: number;
  payload?: { object?: Record<string, unknown> };
};

function minutesBetween(start?: string | null, end?: string | null) {
  const from = Date.parse(start || "");
  const to = Date.parse(end || "");
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) return 0;
  return Math.max(0, Math.round((to - from) / 60000));
}

function offerMinutes(sessionOffer: number | null) {
  if (sessionOffer && sessionOffer > 0) return sessionOffer;
  return Number(process.env.WEBINAR_OFFER_AT_MINUTES || "0") || 0;
}

export async function classifySessionAttendance(sessionId: string) {
  const webinar = await getSession(sessionId);
  if (!webinar) return;
  const registrations = await listRegistrationsForSession(sessionId);
  const offerAt = offerMinutes(webinar.offerAtMinutes);
  const offerInstant = new Date(webinar.scheduledStartAt).getTime() + offerAt * 60_000;
  const sessionEnd = new Date(new Date(webinar.scheduledStartAt).getTime() + webinar.durationMinutes * 60_000).toISOString();

  for (const registration of registrations) {
    const intervals = await listAttendanceIntervals(registration.id);
    const attended = intervals.length > 0;
    let watch = 0;
    let reached = false;
    for (const interval of intervals) {
      const leave = (interval.leave_at as string | null) || sessionEnd;
      watch += minutesBetween(interval.join_at as string, leave);
      if (offerAt > 0 && Date.parse(String(interval.join_at)) <= offerInstant && Date.parse(leave) >= offerInstant) {
        reached = true;
      }
    }
    const contact = await getContactById(registration.contactId);
    await updateRegistration(registration.id, {
      attendance_status: attended ? "attended" : "no_show",
      watch_minutes: watch,
      reached_offer: reached,
    });
    if (!contact) continue;
    const tags: string[] = attended
      ? [AC_TAGS.webinarAttended, ...(reached ? [AC_TAGS.webinarOffer] : offerAt > 0 ? [AC_TAGS.webinarLeftBeforeOffer] : [])]
      : [AC_TAGS.webinarNoShow];
    // ActiveCampaign only starts a follow-up when its tag is newly added, so drop
    // last time's outcome. Zoom and the scheduled job can both classify a session.
    // Only the first one clears, or the follow-ups would start twice.
    const claim = `outcome_${registration.id}`;
    let claimed = false;
    try {
      // Applicants are taken out of the sales follow-ups that these tags start.
      if (await hasApplied(contact.id)) tags.unshift(AC_TAGS.webinarApplied);
      claimed = await claimEvent({
        eventName: "webinar_outcome_tagged",
        eventId: claim,
        contactId: contact.id,
        webinarRegistrationId: registration.id,
      });
      await recordWebinarContact({
        email: contact.email,
        subscribe: false,
        clearTags: claimed ? OUTCOME_TAGS : [],
        tags,
        fields: { "webinar:watch-minutes": String(watch), last_funnel: "webinar" },
      });
    } catch (error) {
      console.error("attendance_ac_sync_failed", error instanceof Error ? error.message : "unknown");
      if (claimed) await releaseEvent(claim).catch(() => undefined);
    }
  }
}

export async function handleZoomEvent(body: ZoomBody) {
  const object = (body.payload?.object || {}) as {
    id?: string | number;
    start_time?: string;
    occurrence_id?: string;
    occurrences?: { occurrence_id?: string; start_time?: string }[];
    participant?: { email?: string; join_time?: string; leave_time?: string; registrant_id?: string };
  };
  const meetingId = object.id != null ? String(object.id).replace(/\s+/g, "") : zoomMeetingId();
  if (zoomMeetingId() && meetingId && meetingId !== zoomMeetingId()) {
    return { ignored: "other-meeting" };
  }
  const occurrenceId = object.occurrence_id || object.occurrences?.[0]?.occurrence_id || null;
  const startIso = object.start_time || object.occurrences?.[0]?.start_time || null;
  const session = await findSessionByZoom({ meetingId, occurrenceId, startIso });

  if (body.event === "recording.completed") {
    return { ok: true, published: await publishReadyReplays() };
  }

  if (body.event === "meeting.registration_created") {
    return { ok: true, ignored: "site-owns-registration" };
  }

  if (body.event === "meeting.participant_joined" || body.event === "meeting.participant_left") {
    const email = normalizeEmail(object.participant?.email || "");
    const registration = await findRegistrationForZoom({
      email: email || null,
      registrantId: object.participant?.registrant_id || null,
      sessionId: session?.id || null,
    });
    if (!registration || !session) return { ignored: "unknown-attendee" };
    const eventId = `${body.event}:${body.event_ts || ""}:${registration.id}`;
    if (body.event === "meeting.participant_joined") {
      await recordAttendanceInterval({
        registrationId: registration.id,
        sessionId: session.id,
        joinAt: object.participant?.join_time || new Date().toISOString(),
        sourceEventId: eventId,
      });
      await updateRegistration(registration.id, {
        last_join_at: object.participant?.join_time || new Date().toISOString(),
        attendance_status: "attended",
      });
    } else {
      await closeOpenAttendanceInterval(registration.id, object.participant?.leave_time || new Date().toISOString());
      await updateRegistration(registration.id, {
        last_leave_at: object.participant?.leave_time || new Date().toISOString(),
      });
    }
    return { ok: true };
  }

  if ((body.event === "meeting.ended" || body.event === "webinar.ended") && session) {
    await updateSession(session.id, { status: "completed" });
    await classifySessionAttendance(session.id);
    return { ok: true };
  }

  return { ignored: "unsupported-event" };
}
