import { offer, reminderOffsetsMinutes, webinarDefaults } from "@/config/app";
import { getAdminDb } from "@/lib/db/client";
import { mapContact, mapEntitlement, mapOrder, mapRegistration, mapSession } from "@/lib/db/mappers";
import { hashToken, randomToken } from "@/lib/security/crypto";
import {
  defaultSchedule,
  deriveSessionStatus,
  isRegistrationOpen,
  nextWeeklyStarts,
  slugForStart,
  toPublicSession,
} from "@/lib/webinar/schedule";
import type {
  Attribution,
  Contact,
  Order,
  ProductEntitlement,
  PublicSession,
  WebinarRegistration,
  WebinarSession,
} from "@/types/funnel";

function nowIso() {
  return new Date().toISOString();
}

export async function ensureUpcomingSessions(now = new Date()) {
  const db = getAdminDb();
  const starts = nextWeeklyStarts(now, webinarDefaults.generateAhead);
  const { data: existing } = await db
    .from("webinar_sessions")
    .select("*")
    .gte("scheduled_start_at", new Date(now.getTime() - 7 * 24 * 60 * 60_000).toISOString());
  const sessions = (existing || []).map((row) => mapSession(row));

  for (const start of starts) {
    const iso = start.toISOString();
    const already = sessions.find(
      (session) =>
        session.overrideKind === "none" &&
        Math.abs(new Date(session.scheduledStartAt).getTime() - start.getTime()) < 60_000,
    );
    if (already) continue;
    const slug = slugForStart(start);
    await db.from("webinar_sessions").upsert(
      {
        title: webinarDefaults.title,
        slug,
        scheduled_start_at: iso,
        timezone: webinarDefaults.timezone,
        duration_minutes: webinarDefaults.durationMinutes,
        registration_closes_at: new Date(
          start.getTime() - defaultSchedule.registrationCutoffMinutes * 60_000,
        ).toISOString(),
        status: "registration_open",
        override_kind: "none",
        zoom_meeting_id: process.env.ZOOM_MEETING_ID ? String(process.env.ZOOM_MEETING_ID).replace(/\s+/g, "") : null,
        offer_at_minutes: Number(process.env.WEBINAR_OFFER_AT_MINUTES || "0") || null,
      },
      { onConflict: "slug" },
    );
  }

  const { data } = await db.from("webinar_sessions").select("*").order("scheduled_start_at", { ascending: true });
  return (data || []).map((row) => mapSession(row));
}

export async function listSessions() {
  await ensureUpcomingSessions();
  const db = getAdminDb();
  const { data, error } = await db.from("webinar_sessions").select("*").order("scheduled_start_at", { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => mapSession(row));
}

export async function getSession(id: string) {
  const db = getAdminDb();
  const { data, error } = await db.from("webinar_sessions").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapSession(data) : null;
}

export async function getAssignableSession(now = new Date()) {
  const sessions = await listSessions();
  const open = sessions.find((session) => isRegistrationOpen(session, now));
  if (open) return open;
  return null;
}

export async function getPublicUpcoming(now = new Date()): Promise<PublicSession | null> {
  const sessions = await listSessions();
  const live = sessions.find((session) => deriveSessionStatus(session, now) === "live");
  if (live) return toPublicSession(live, now);
  const next = sessions.find((session) => {
    const status = deriveSessionStatus(session, now);
    return status !== "canceled" && status !== "completed";
  });
  return next ? toPublicSession(next, now) : null;
}

export async function upsertContact(input: {
  firstName: string;
  email: string;
  phone?: string | null;
  emailMarketingConsent: boolean;
  smsMarketingConsent: boolean;
  attribution: Attribution;
}) {
  const db = getAdminDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const { data: existing } = await db.from("contacts").select("*").eq("normalized_email", normalizedEmail).maybeSingle();
  if (existing) {
    const { data, error } = await db
      .from("contacts")
      .update({
        first_name: input.firstName,
        phone: input.phone || existing.phone,
        email_marketing_consent: existing.email_marketing_consent || input.emailMarketingConsent,
        sms_marketing_consent: existing.sms_marketing_consent || input.smsMarketingConsent,
        consent_timestamp: nowIso(),
        updated_at: nowIso(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw error;
    return mapContact(data);
  }

  const { data, error } = await db
    .from("contacts")
    .insert({
      first_name: input.firstName,
      email: input.email.trim(),
      normalized_email: normalizedEmail,
      phone: input.phone || null,
      email_marketing_consent: input.emailMarketingConsent,
      sms_marketing_consent: input.smsMarketingConsent,
      consent_timestamp: nowIso(),
      consent_text_version: "2026-12-28",
      original_source: input.attribution.utmSource || input.attribution.referrer || "direct",
      original_utm_source: input.attribution.utmSource || null,
      original_utm_medium: input.attribution.utmMedium || null,
      original_utm_campaign: input.attribution.utmCampaign || null,
      original_utm_content: input.attribution.utmContent || null,
      original_utm_term: input.attribution.utmTerm || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapContact(data);
}

export async function registerForSession(input: {
  contact: Contact;
  session: WebinarSession;
  attribution: Attribution;
}) {
  const db = getAdminDb();
  const { data: existing } = await db
    .from("webinar_registrations")
    .select("*")
    .eq("contact_id", input.contact.id)
    .eq("webinar_session_id", input.session.id)
    .maybeSingle();

  const token = randomToken();
  if (existing) {
    const { data, error } = await db
      .from("webinar_registrations")
      .update({
        confirmation_token_hash: hashToken(token),
        updated_at: nowIso(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw error;
    return { registration: mapRegistration(data), token, duplicate: true };
  }

  const { data, error } = await db
    .from("webinar_registrations")
    .insert({
      contact_id: input.contact.id,
      webinar_session_id: input.session.id,
      confirmation_token_hash: hashToken(token),
      utm_source: input.attribution.utmSource || null,
      utm_medium: input.attribution.utmMedium || null,
      utm_campaign: input.attribution.utmCampaign || null,
      utm_content: input.attribution.utmContent || null,
      utm_term: input.attribution.utmTerm || null,
      landing_page: input.attribution.landingPage || null,
      referrer: input.attribution.referrer || null,
      click_identifiers: input.attribution.clickIdentifiers || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return { registration: mapRegistration(data), token, duplicate: false };
}

export async function getRegistrationByToken(token: string) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("webinar_registrations")
    .select("*")
    .eq("confirmation_token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const registration = mapRegistration(data);
  const [{ data: contact }, { data: session }] = await Promise.all([
    db.from("contacts").select("*").eq("id", registration.contactId).single(),
    db.from("webinar_sessions").select("*").eq("id", registration.webinarSessionId).single(),
  ]);
  if (!contact || !session) return null;
  return {
    registration,
    contact: mapContact(contact),
    session: mapSession(session),
  };
}

export async function updateRegistration(id: string, patch: Record<string, unknown>) {
  const db = getAdminDb();
  const { error } = await db
    .from("webinar_registrations")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id);
  if (error) throw error;
}

export async function recordEvent(input: {
  eventName: string;
  eventId: string;
  anonymousSessionId?: string | null;
  contactId?: string | null;
  webinarRegistrationId?: string | null;
  metadata?: Record<string, unknown> | null;
}) {
  const db = getAdminDb();
  const { error } = await db.from("funnel_events").upsert(
    {
      event_name: input.eventName,
      event_id: input.eventId,
      anonymous_session_id: input.anonymousSessionId || null,
      contact_id: input.contactId || null,
      webinar_registration_id: input.webinarRegistrationId || null,
      metadata: input.metadata || null,
    },
    { onConflict: "event_id" },
  );
  if (error && error.code !== "23505") throw error;
}

export async function scheduleReminders(registration: WebinarRegistration, session: WebinarSession, emailConsent: boolean, smsConsent: boolean) {
  const db = getAdminDb();
  const start = new Date(session.scheduledStartAt).getTime();
  const now = Date.now();
  const rows = [
    {
      contact_id: registration.contactId,
      webinar_registration_id: registration.id,
      channel: "email",
      message_type: "confirmation",
      scheduled_at: new Date().toISOString(),
      status: "pending",
    },
    ...reminderOffsetsMinutes.map((item) => ({
      contact_id: registration.contactId,
      webinar_registration_id: registration.id,
      channel: "email" as const,
      message_type: item.type,
      scheduled_at: new Date(start - item.minutesBefore * 60_000).toISOString(),
      status: start - item.minutesBefore * 60_000 <= now ? "skipped" : "pending",
    })),
  ];

  if (smsConsent) {
    rows.push(
      ...reminderOffsetsMinutes
        .filter((item) => item.minutesBefore <= 60)
        .map((item) => ({
          contact_id: registration.contactId,
          webinar_registration_id: registration.id,
          channel: "sms" as const,
          message_type: item.type,
          scheduled_at: new Date(start - item.minutesBefore * 60_000).toISOString(),
          status: start - item.minutesBefore * 60_000 <= now ? "skipped" : "pending",
        })),
    );
  }

  if (!emailConsent) {
    // Confirmation is transactional. Marketing reminders still require consent.
    for (const row of rows) {
      if (row.channel === "email" && row.message_type !== "confirmation") {
        row.status = "skipped";
      }
    }
  }

  await db.from("scheduled_communications").upsert(rows, {
    onConflict: "webinar_registration_id,channel,message_type",
  });
}

export async function getEntitlement(contactId: string, productId = offer.productId) {
  const db = getAdminDb();
  const { data } = await db
    .from("product_entitlements")
    .select("*")
    .eq("contact_id", contactId)
    .eq("product_id", productId)
    .maybeSingle();
  return data ? mapEntitlement(data) : null;
}

export async function getContactByEmail(email: string) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("contacts")
    .select("*")
    .eq("normalized_email", email.trim().toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return data ? mapContact(data) : null;
}

export async function getOrder(id: string) {
  const db = getAdminDb();
  const { data, error } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapOrder(data) : null;
}

export async function getPaidOrder(contactId: string, productId = offer.productId) {
  const db = getAdminDb();
  const { data } = await db
    .from("orders")
    .select("*")
    .eq("contact_id", contactId)
    .eq("product_id", productId)
    .eq("payment_status", "paid")
    .order("paid_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? mapOrder(data) : null;
}

export async function createPendingOrder(input: {
  contactId: string;
  registrationId: string;
}) {
  const db = getAdminDb();
  const existing = await getPaidOrder(input.contactId);
  if (existing) return existing;
  const { data, error } = await db
    .from("orders")
    .insert({
      contact_id: input.contactId,
      webinar_registration_id: input.registrationId,
      product_id: offer.productId,
      payment_provider: process.env.PAYMENT_PROVIDER || "whop",
      currency: offer.currency,
      gross_amount: offer.priceMinor,
      payment_status: "pending",
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapOrder(data);
}

export async function markOrderPaid(input: {
  provider: string;
  providerOrderId: string;
  orderId?: string;
  contactId?: string;
  email?: string;
  registrationId?: string;
}) {
  const db = getAdminDb();
  const { data: existing } = await db
    .from("orders")
    .select("*")
    .eq("payment_provider", input.provider)
    .eq("provider_order_id", input.providerOrderId)
    .maybeSingle();
  if (existing?.payment_status === "paid") return mapOrder(existing);

  let order = existing ? mapOrder(existing) : null;
  if (!order && input.orderId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.orderId)) {
    order = await getOrder(input.orderId);
  }
  if (!order && input.contactId) {
    const { data } = await db
      .from("orders")
      .select("*")
      .eq("contact_id", input.contactId)
      .eq("product_id", offer.productId)
      .eq("payment_status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    order = data ? mapOrder(data) : null;
  }
  if (!order && input.email) {
    const contact = await getContactByEmail(input.email);
    if (contact) {
      const paid = await getPaidOrder(contact.id);
      if (paid) return paid;
      const { data } = await db
        .from("orders")
        .select("*")
        .eq("contact_id", contact.id)
        .eq("product_id", offer.productId)
        .eq("payment_status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      order = data ? mapOrder(data) : null;
    }
  }
  if (!order) throw new Error("Order not found");

  const { data, error } = await db
    .from("orders")
    .update({
      provider_order_id: input.providerOrderId,
      payment_status: "paid",
      fulfillment_status: "fulfilled",
      paid_at: nowIso(),
      updated_at: nowIso(),
    })
    .eq("id", order.id)
    .select("*")
    .single();
  if (error) throw error;

  await db.from("product_entitlements").upsert(
    {
      contact_id: order.contactId,
      product_id: offer.productId,
      provider_entitlement_id: input.providerOrderId,
      access_status: "active",
      granted_at: nowIso(),
    },
    { onConflict: "contact_id,product_id" },
  );

  if (order.webinarRegistrationId) {
    await updateRegistration(order.webinarRegistrationId, { special_offer_status: "purchased" });
  }
  return mapOrder(data);
}

export async function hitRateLimit(key: string, limit: number, windowMs: number) {
  const db = getAdminDb();
  const { data } = await db.from("rate_limits").select("*").eq("key", key).maybeSingle();
  const now = Date.now();
  if (!data || now - new Date(data.window_started_at).getTime() > windowMs) {
    await db.from("rate_limits").upsert({ key, count: 1, window_started_at: new Date().toISOString() });
    return true;
  }
  if (data.count >= limit) return false;
  await db.from("rate_limits").update({ count: data.count + 1 }).eq("key", key);
  return true;
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const db = getAdminDb();
  const { data } = await db.from("app_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

export async function setSetting(key: string, value: unknown) {
  const db = getAdminDb();
  const { error } = await db.from("app_settings").upsert({ key, value, updated_at: nowIso() });
  if (error) throw error;
}

export async function updateSession(id: string, patch: Record<string, unknown>) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("webinar_sessions")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return mapSession(data);
}

export async function createSpecialSession(input: {
  title: string;
  scheduledStartAt: string;
  durationMinutes: number;
}) {
  const db = getAdminDb();
  const start = new Date(input.scheduledStartAt);
  const slug = `special-${start.toISOString().replace(/[:.]/g, "-")}`;
  const { data, error } = await db
    .from("webinar_sessions")
    .insert({
      title: input.title,
      slug,
      scheduled_start_at: start.toISOString(),
      timezone: webinarDefaults.timezone,
      duration_minutes: input.durationMinutes,
      registration_closes_at: start.toISOString(),
      status: "registration_open",
      override_kind: "special",
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapSession(data);
}

export async function cancelSessionCommunications(sessionId: string) {
  const db = getAdminDb();
  const { data } = await db.from("webinar_registrations").select("id").eq("webinar_session_id", sessionId);
  const ids = (data || []).map((row) => row.id);
  if (!ids.length) return;
  await db
    .from("scheduled_communications")
    .update({ status: "canceled", updated_at: nowIso() })
    .in("webinar_registration_id", ids)
    .eq("status", "pending");
}

export async function rescheduleSessionCommunications(session: WebinarSession) {
  const db = getAdminDb();
  const { data: registrations } = await db
    .from("webinar_registrations")
    .select("id")
    .eq("webinar_session_id", session.id);
  const ids = (registrations || []).map((row) => row.id);
  if (!ids.length) return;
  const start = new Date(session.scheduledStartAt).getTime();
  const now = Date.now();
  for (const item of reminderOffsetsMinutes) {
    const scheduled = start - item.minutesBefore * 60_000;
    await db
      .from("scheduled_communications")
      .update({
        scheduled_at: new Date(scheduled).toISOString(),
        status: scheduled <= now ? "skipped" : "pending",
        updated_at: nowIso(),
      })
      .in("webinar_registration_id", ids)
      .eq("message_type", item.type)
      .in("status", ["pending", "skipped"]);
  }
}

export async function listDueCommunications(limit = 50) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("scheduled_communications")
    .select("*")
    .in("status", ["pending", "queued"])
    .lte("scheduled_at", nowIso())
    .order("scheduled_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function updateCommunication(id: string, patch: Record<string, unknown>) {
  const db = getAdminDb();
  const { error } = await db
    .from("scheduled_communications")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id);
  if (error) throw error;
}

export async function getContactById(id: string) {
  const db = getAdminDb();
  const { data, error } = await db.from("contacts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapContact(data) : null;
}

export async function getRegistrationById(id: string) {
  const db = getAdminDb();
  const { data, error } = await db.from("webinar_registrations").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapRegistration(data) : null;
}

export async function findRegistrationForZoom(input: { email?: string | null; registrantId?: string | null; sessionId?: string | null }) {
  const db = getAdminDb();
  if (input.registrantId) {
    const { data } = await db
      .from("webinar_registrations")
      .select("*")
      .eq("zoom_registrant_id", input.registrantId)
      .maybeSingle();
    if (data) return mapRegistration(data);
  }
  if (input.email) {
    const contact = await getContactByEmail(input.email);
    if (!contact) return null;
    let query = db.from("webinar_registrations").select("*").eq("contact_id", contact.id);
    if (input.sessionId) query = query.eq("webinar_session_id", input.sessionId);
    const { data } = await query.order("registered_at", { ascending: false }).limit(1).maybeSingle();
    return data ? mapRegistration(data) : null;
  }
  return null;
}

export async function recordAttendanceInterval(input: {
  registrationId: string;
  sessionId: string;
  joinAt: string;
  leaveAt?: string | null;
  sourceEventId: string;
}) {
  const db = getAdminDb();
  const { error } = await db.from("attendance_intervals").upsert(
    {
      webinar_registration_id: input.registrationId,
      webinar_session_id: input.sessionId,
      join_at: input.joinAt,
      leave_at: input.leaveAt || null,
      source_event_id: input.sourceEventId,
    },
    { onConflict: "webinar_registration_id,source_event_id" },
  );
  if (error && error.code !== "23505") throw error;
}

export async function closeOpenAttendanceInterval(registrationId: string, leaveAt: string) {
  const db = getAdminDb();
  const { data } = await db
    .from("attendance_intervals")
    .select("*")
    .eq("webinar_registration_id", registrationId)
    .is("leave_at", null)
    .order("join_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return;
  await db.from("attendance_intervals").update({ leave_at: leaveAt }).eq("id", data.id);
}

export async function listAttendanceIntervals(registrationId: string) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("attendance_intervals")
    .select("*")
    .eq("webinar_registration_id", registrationId)
    .order("join_at", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function listRegistrationsForSession(sessionId: string) {
  const db = getAdminDb();
  const { data, error } = await db.from("webinar_registrations").select("*").eq("webinar_session_id", sessionId);
  if (error) throw error;
  return (data || []).map((row) => mapRegistration(row));
}

export async function findSessionByZoom(input: { meetingId?: string | null; occurrenceId?: string | null; startIso?: string | null }) {
  const db = getAdminDb();
  if (input.occurrenceId) {
    const { data } = await db.from("webinar_sessions").select("*").eq("zoom_occurrence_id", input.occurrenceId).maybeSingle();
    if (data) return mapSession(data);
  }
  if (input.startIso) {
    const start = new Date(input.startIso).getTime();
    const { data } = await db.from("webinar_sessions").select("*");
    const match = (data || [])
      .map((row) => mapSession(row))
      .find((session) => Math.abs(new Date(session.scheduledStartAt).getTime() - start) < 60_000);
    if (match) return match;
  }
  if (input.meetingId) {
    const { data } = await db
      .from("webinar_sessions")
      .select("*")
      .eq("zoom_meeting_id", String(input.meetingId).replace(/\s+/g, ""))
      .order("scheduled_start_at", { ascending: true });
    const sessions = (data || []).map((row) => mapSession(row));
    return sessions.find((session) => session.status !== "completed" && session.status !== "canceled") || sessions[0] || null;
  }
  return null;
}

export async function updateContact(id: string, patch: Record<string, unknown>) {
  const db = getAdminDb();
  const { error } = await db
    .from("contacts")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id);
  if (error) throw error;
}

export type { Order, ProductEntitlement };
