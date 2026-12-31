import { offer, reminderOffsetsMinutes, webinarDefaults } from "@/config/app";
import { getAdminDb } from "@/lib/db/client";
import { mapContact, mapEntitlement, mapOrder, mapRegistration, mapSession } from "@/lib/db/mappers";
import { parseRefund, refundAgainstOrder } from "@/lib/integrations/whop-events";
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
  // Match on slug, which never changes, so a canceled or rescheduled week stays
  // that way. ignoreDuplicates keeps concurrent requests from overwriting rows.
  const { error: insertError } = await db.from("webinar_sessions").upsert(
    nextWeeklyStarts(now, webinarDefaults.generateAhead).map((start) => ({
      title: webinarDefaults.title,
      slug: slugForStart(start),
      scheduled_start_at: start.toISOString(),
      timezone: webinarDefaults.timezone,
      duration_minutes: webinarDefaults.durationMinutes,
      registration_closes_at: new Date(
        start.getTime() - defaultSchedule.registrationCutoffMinutes * 60_000,
      ).toISOString(),
      status: "registration_open",
      override_kind: "none",
      zoom_meeting_id: process.env.ZOOM_MEETING_ID ? String(process.env.ZOOM_MEETING_ID).replace(/\s+/g, "") : null,
      offer_at_minutes: Number(process.env.WEBINAR_OFFER_AT_MINUTES || "0") || null,
    })),
    { onConflict: "slug", ignoreDuplicates: true },
  );
  if (insertError) throw insertError;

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

  if (existing) return { registration: mapRegistration(existing), duplicate: true };

  const { data, error } = await db
    .from("webinar_registrations")
    .insert({
      contact_id: input.contact.id,
      webinar_session_id: input.session.id,
      confirmation_token_hash: hashToken(randomToken()),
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
  return { registration: mapRegistration(data), duplicate: false };
}

export type RegistrationLookup = { id: string } | { token: string };

export async function getRegistrationRecord(lookup: RegistrationLookup) {
  const db = getAdminDb();
  const query = db.from("webinar_registrations").select("*");
  const { data, error } = await (
    "id" in lookup ? query.eq("id", lookup.id) : query.eq("confirmation_token_hash", hashToken(lookup.token))
  ).maybeSingle();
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

/** Marks the contact's newest registration as applied. Null when they never registered. */
export async function markLatestRegistrationApplied(contactId: string, status: "qualified" | "not_qualified") {
  const db = getAdminDb();
  const { data, error } = await db
    .from("webinar_registrations")
    .select("id")
    .eq("contact_id", contactId)
    .order("registered_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  await updateRegistration(data.id, { application_status: status });
  return data.id as string;
}

export async function hasApplied(contactId: string) {
  const { data, error } = await getAdminDb()
    .from("funnel_events")
    .select("event_id")
    .eq("event_name", "application_completed")
    .eq("contact_id", contactId)
    .limit(1);
  if (error) throw error;
  return Boolean(data?.length);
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

/** Records a one-time event. False when it was already recorded, even by a parallel request. */
export async function claimEvent(input: {
  eventName: string;
  eventId: string;
  contactId: string;
  webinarRegistrationId: string;
}) {
  const db = getAdminDb();
  const { error } = await db.from("funnel_events").insert({
    event_name: input.eventName,
    event_id: input.eventId,
    contact_id: input.contactId,
    webinar_registration_id: input.webinarRegistrationId,
  });
  if (error?.code === "23505") return false;
  if (error) throw error;
  return true;
}

export async function releaseEvent(eventId: string) {
  const db = getAdminDb();
  const { error } = await db.from("funnel_events").delete().eq("event_id", eventId);
  if (error) throw error;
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

/** A partial refund does not take the product away. */
const ownedStatuses = ["paid", "partially_refunded"] as const;

function isOwned(order: Order) {
  return (ownedStatuses as readonly string[]).includes(order.paymentStatus);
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
    .in("payment_status", [...ownedStatuses])
    .order("paid_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? mapOrder(data) : null;
}

/** True when one of the given checkouts was paid for by this contact and not fully refunded. */
export async function ownsPaidOrder(contactId: string, orderIds: string[]) {
  if (!orderIds.length) return false;
  const db = getAdminDb();
  const { data, error } = await db
    .from("orders")
    .select("id")
    .eq("contact_id", contactId)
    .in("id", orderIds)
    .in("payment_status", [...ownedStatuses])
    .limit(1);
  if (error) throw error;
  return Boolean(data?.length);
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

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getOrderByProviderId(provider: string, providerOrderId: string) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("orders")
    .select("*")
    .eq("payment_provider", provider)
    .eq("provider_order_id", providerOrderId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapOrder(data) : null;
}

async function getLatestPendingOrder(contactId: string) {
  const db = getAdminDb();
  const { data, error } = await db
    .from("orders")
    .select("*")
    .eq("contact_id", contactId)
    .eq("product_id", offer.productId)
    .eq("payment_status", "pending")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? mapOrder(data) : null;
}

async function setEntitlement(contactId: string, patch: Record<string, unknown>) {
  const db = getAdminDb();
  const { error } = await db
    .from("product_entitlements")
    .upsert({ contact_id: contactId, product_id: offer.productId, ...patch }, { onConflict: "contact_id,product_id" });
  if (error) throw error;
}

/**
 * Safe to call more than once per purchase: Whop reports the same sale as both a
 * payment (pay_) and a membership (mem_), in either order.
 */
export async function markOrderPaid(input: {
  provider: string;
  providerOrderId: string;
  orderId?: string;
  contactId?: string;
  email?: string;
}) {
  const db = getAdminDb();
  let order = await getOrderByProviderId(input.provider, input.providerOrderId);
  if (!order && input.orderId && uuidPattern.test(input.orderId)) order = await getOrder(input.orderId);
  if (!order) {
    const contactId = input.contactId || (input.email && (await getContactByEmail(input.email))?.id);
    if (contactId) order = (await getPaidOrder(contactId)) || (await getLatestPendingOrder(contactId));
  }
  if (!order) throw new Error("Order not found");

  if (order.paymentStatus === "pending" || order.paymentStatus === "failed") {
    const { error } = await db
      .from("orders")
      .update({
        provider_order_id: input.providerOrderId,
        payment_status: "paid",
        fulfillment_status: "fulfilled",
        paid_at: nowIso(),
        updated_at: nowIso(),
      })
      .eq("id", order.id)
      .in("payment_status", ["pending", "failed"]);
    if (error) throw error;
    order = (await getOrder(order.id)) || order;
  }

  // Refunds refer to the payment, so its id wins over the membership's.
  if (input.providerOrderId.startsWith("pay_") && !order.providerOrderId?.startsWith("pay_")) {
    const { error } = await db
      .from("orders")
      .update({ provider_order_id: input.providerOrderId, updated_at: nowIso() })
      .eq("id", order.id);
    if (error) throw error;
    order = { ...order, providerOrderId: input.providerOrderId };
  }

  // A late or repeated notice must not restore access after a full refund.
  if (!isOwned(order)) return order;

  await setEntitlement(order.contactId, {
    provider_entitlement_id: order.providerOrderId,
    access_status: "active",
    granted_at: order.paidAt || nowIso(),
    revoked_at: null,
  });
  if (order.webinarRegistrationId) {
    await updateRegistration(order.webinarRegistrationId, { special_offer_status: "purchased" });
  }
  return order;
}

/** Returns null when the refund is for something this funnel did not sell. */
export async function applyRefund(provider: string, refund: NonNullable<ReturnType<typeof parseRefund>>) {
  const db = getAdminDb();
  let order = await getOrderByProviderId(provider, refund.paymentId);
  if (!order && refund.orderId && uuidPattern.test(refund.orderId)) order = await getOrder(refund.orderId);
  if (!order && refund.membershipId) order = await getOrderByProviderId(provider, refund.membershipId);
  if (!order) return null;

  // One event per refund, then total them, so repeated notices never double count.
  await recordEvent({
    eventName: "course_refunded",
    eventId: `refund_${refund.refundId}`,
    contactId: order.contactId,
    webinarRegistrationId: order.webinarRegistrationId,
    metadata: { orderId: order.id, amountMinor: refundAgainstOrder(refund, order.grossAmount) },
  });
  const { data: events, error: eventsError } = await db
    .from("funnel_events")
    .select("metadata")
    .eq("event_name", "course_refunded")
    .eq("metadata->>orderId", order.id);
  if (eventsError) throw eventsError;
  const total = (events || []).reduce((sum, event) => sum + Number(event.metadata?.amountMinor || 0), 0);
  const refunded = Math.min(order.grossAmount, total);
  const full = refunded >= order.grossAmount;

  const { error } = await db
    .from("orders")
    .update({
      refunded_amount: refunded,
      payment_status: full ? "refunded" : "partially_refunded",
      ...(full ? { fulfillment_status: "revoked" } : {}),
      updated_at: nowIso(),
    })
    .eq("id", order.id);
  if (error) throw error;

  if (full && !(await getPaidOrder(order.contactId))) {
    await setEntitlement(order.contactId, { access_status: "revoked", revoked_at: nowIso() });
  }
  return order.id;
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
    .in("status", ["pending", "queued"]);
}

export async function rescheduleSessionCommunications(session: WebinarSession, options: { restore?: boolean } = {}) {
  const db = getAdminDb();
  const { data: registrations, error } = await db
    .from("webinar_registrations")
    .select("id, contacts(email_marketing_consent)")
    .eq("webinar_session_id", session.id);
  if (error) throw error;
  const rows = registrations || [];
  // Email reminders need consent. SMS rows only exist when consent was given.
  const consented = rows.filter(
    (row) => (row.contacts as unknown as { email_marketing_consent?: boolean } | null)?.email_marketing_consent,
  );
  const audiences = [
    { channel: "email", ids: consented.map((row) => row.id) },
    { channel: "sms", ids: rows.map((row) => row.id) },
  ].filter((audience) => audience.ids.length);

  const start = new Date(session.scheduledStartAt).getTime();
  const now = Date.now();
  for (const item of reminderOffsetsMinutes) {
    const scheduled = start - item.minutesBefore * 60_000;
    for (const { channel, ids } of audiences) {
      const { error: updateError } = await db
        .from("scheduled_communications")
        .update({
          scheduled_at: new Date(scheduled).toISOString(),
          status: scheduled <= now ? "skipped" : "pending",
          updated_at: nowIso(),
        })
        .in("webinar_registration_id", ids)
        .eq("channel", channel)
        .eq("message_type", item.type)
        .in("status", options.restore ? ["pending", "queued", "skipped", "canceled"] : ["pending", "queued", "skipped"]);
      if (updateError) throw updateError;
    }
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
    // Zoom reuses a registrant ID across the weeks of a recurring meeting.
    let query = db.from("webinar_registrations").select("*").eq("zoom_registrant_id", input.registrantId);
    if (input.sessionId) query = query.eq("webinar_session_id", input.sessionId);
    const { data } = await query.order("registered_at", { ascending: false }).limit(1).maybeSingle();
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
  // Every week shares one meeting ID and Zoom reports when the host really
  // started, so take the closest session in time and never one from another week.
  const { data, error } = await db.from("webinar_sessions").select("*").neq("status", "canceled");
  if (error) throw error;
  const at = input.startIso ? Date.parse(input.startIso) : Date.now();
  const meetingId = input.meetingId ? String(input.meetingId).replace(/\s+/g, "") : null;
  const distance = (session: WebinarSession) => Math.abs(new Date(session.scheduledStartAt).getTime() - at);
  const [closest] = (data || [])
    .map((row) => mapSession(row))
    .filter((session) => !session.zoomMeetingId || !meetingId || session.zoomMeetingId === meetingId)
    .sort((left, right) => distance(left) - distance(right));
  return closest && distance(closest) <= 12 * 60 * 60_000 ? closest : null;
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
