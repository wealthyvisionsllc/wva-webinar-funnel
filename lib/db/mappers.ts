import type {
  Contact,
  Order,
  ProductEntitlement,
  ScheduledCommunication,
  WebinarRegistration,
  WebinarSession,
} from "@/types/funnel";

type Row = Record<string, unknown>;

const str = (value: unknown) => (typeof value === "string" ? value : value == null ? null : String(value));
const bool = (value: unknown) => Boolean(value);
const num = (value: unknown) => (typeof value === "number" ? value : Number(value || 0));

export function mapContact(row: Row): Contact {
  return {
    id: String(row.id),
    firstName: String(row.first_name),
    email: String(row.email),
    normalizedEmail: String(row.normalized_email),
    phone: str(row.phone),
    emailMarketingConsent: bool(row.email_marketing_consent),
    smsMarketingConsent: bool(row.sms_marketing_consent),
    consentTimestamp: str(row.consent_timestamp),
    consentTextVersion: str(row.consent_text_version),
    originalSource: str(row.original_source),
    originalUtmSource: str(row.original_utm_source),
    originalUtmMedium: str(row.original_utm_medium),
    originalUtmCampaign: str(row.original_utm_campaign),
    originalUtmContent: str(row.original_utm_content),
    originalUtmTerm: str(row.original_utm_term),
    closeLeadId: str(row.close_lead_id),
    acContactId: str(row.ac_contact_id),
    unsubscribedAt: str(row.unsubscribed_at),
    emailSuppressed: bool(row.email_suppressed),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapSession(row: Row): WebinarSession {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    scheduledStartAt: String(row.scheduled_start_at),
    timezone: String(row.timezone),
    durationMinutes: num(row.duration_minutes),
    registrationOpensAt: str(row.registration_opens_at),
    registrationClosesAt: str(row.registration_closes_at),
    status: row.status as WebinarSession["status"],
    capacity: row.capacity == null ? null : num(row.capacity),
    provider: str(row.provider),
    providerEventId: str(row.provider_event_id),
    secureAccessConfiguration: (row.secure_access_configuration as Record<string, unknown> | null) ?? null,
    replayEnabled: bool(row.replay_enabled),
    replayUrl: str(row.replay_url),
    replayExpiresAt: str(row.replay_expires_at),
    zoomMeetingId: str(row.zoom_meeting_id),
    zoomOccurrenceId: str(row.zoom_occurrence_id),
    offerAtMinutes: row.offer_at_minutes == null ? null : num(row.offer_at_minutes),
    replayPublished: bool(row.replay_published),
    replayShareUrl: str(row.replay_share_url),
    replayPasscode: str(row.replay_passcode),
    replayReadyAt: str(row.replay_ready_at),
    overrideKind: (row.override_kind as WebinarSession["overrideKind"]) || "none",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapRegistration(row: Row): WebinarRegistration {
  return {
    id: String(row.id),
    contactId: String(row.contact_id),
    webinarSessionId: String(row.webinar_session_id),
    confirmationTokenHash: String(row.confirmation_token_hash),
    registeredAt: String(row.registered_at),
    registrationStatus: row.registration_status as WebinarRegistration["registrationStatus"],
    attendanceStatus: row.attendance_status as WebinarRegistration["attendanceStatus"],
    confirmationEmailStatus: row.confirmation_email_status as WebinarRegistration["confirmationEmailStatus"],
    calendarActionStatus: str(row.calendar_action_status),
    specialOfferStatus: row.special_offer_status as WebinarRegistration["specialOfferStatus"],
    applicationStatus: str(row.application_status),
    utmSource: str(row.utm_source),
    utmMedium: str(row.utm_medium),
    utmCampaign: str(row.utm_campaign),
    utmContent: str(row.utm_content),
    utmTerm: str(row.utm_term),
    landingPage: str(row.landing_page),
    referrer: str(row.referrer),
    clickIdentifiers: (row.click_identifiers as Record<string, string> | null) ?? null,
    zoomRegistrantId: str(row.zoom_registrant_id),
    zoomJoinUrl: str(row.zoom_join_url),
    crmSyncStatus: str(row.crm_sync_status),
    acSyncStatus: str(row.ac_sync_status),
    zoomSyncStatus: str(row.zoom_sync_status),
    watchMinutes: num(row.watch_minutes),
    reachedOffer: bool(row.reached_offer),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapOrder(row: Row): Order {
  return {
    id: String(row.id),
    contactId: String(row.contact_id),
    webinarRegistrationId: str(row.webinar_registration_id),
    productId: String(row.product_id),
    paymentProvider: String(row.payment_provider),
    providerOrderId: str(row.provider_order_id),
    currency: String(row.currency),
    grossAmount: num(row.gross_amount),
    refundedAmount: num(row.refunded_amount),
    paymentStatus: row.payment_status as Order["paymentStatus"],
    fulfillmentStatus: row.fulfillment_status as Order["fulfillmentStatus"],
    paidAt: str(row.paid_at),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapEntitlement(row: Row): ProductEntitlement {
  return {
    id: String(row.id),
    contactId: String(row.contact_id),
    productId: String(row.product_id),
    providerEntitlementId: str(row.provider_entitlement_id),
    accessStatus: row.access_status as ProductEntitlement["accessStatus"],
    grantedAt: str(row.granted_at),
    revokedAt: str(row.revoked_at),
  };
}

export function mapCommunication(row: Row): ScheduledCommunication {
  return {
    id: String(row.id),
    contactId: String(row.contact_id),
    webinarRegistrationId: String(row.webinar_registration_id),
    channel: row.channel as ScheduledCommunication["channel"],
    messageType: String(row.message_type),
    scheduledAt: String(row.scheduled_at),
    status: row.status as ScheduledCommunication["status"],
    providerMessageId: str(row.provider_message_id),
    attemptCount: num(row.attempt_count),
    sentAt: str(row.sent_at),
    failureReason: str(row.failure_reason),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
