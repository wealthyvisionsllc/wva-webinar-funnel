export type SessionStatus =
  | "scheduled"
  | "registration_open"
  | "registration_closed"
  | "live"
  | "completed"
  | "canceled";

export type RegistrationStatus = "registered" | "canceled" | "waitlisted";
export type AttendanceStatus = "unknown" | "attended" | "no_show" | "manual";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
export type FulfillmentStatus = "unfulfilled" | "fulfilled" | "revoked" | "failed";
export type SpecialOfferStatus = "unseen" | "viewed" | "checkout_started" | "purchased" | "declined" | "abandoned";
export type CommunicationStatus = "pending" | "queued" | "sent" | "skipped" | "failed" | "canceled";

export type Contact = {
  id: string;
  firstName: string;
  email: string;
  normalizedEmail: string;
  phone: string | null;
  emailMarketingConsent: boolean;
  smsMarketingConsent: boolean;
  consentTimestamp: string | null;
  consentTextVersion: string | null;
  originalSource: string | null;
  originalUtmSource: string | null;
  originalUtmMedium: string | null;
  originalUtmCampaign: string | null;
  originalUtmContent: string | null;
  originalUtmTerm: string | null;
  closeLeadId: string | null;
  acContactId: string | null;
  unsubscribedAt: string | null;
  emailSuppressed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WebinarSession = {
  id: string;
  title: string;
  slug: string;
  scheduledStartAt: string;
  timezone: string;
  durationMinutes: number;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  status: SessionStatus;
  capacity: number | null;
  provider: string | null;
  providerEventId: string | null;
  secureAccessConfiguration: Record<string, unknown> | null;
  replayEnabled: boolean;
  replayUrl: string | null;
  replayExpiresAt: string | null;
  zoomMeetingId: string | null;
  zoomOccurrenceId: string | null;
  offerAtMinutes: number | null;
  replayPublished: boolean;
  replayShareUrl: string | null;
  replayPasscode: string | null;
  replayReadyAt: string | null;
  overrideKind: "none" | "canceled" | "rescheduled" | "special";
  createdAt: string;
  updatedAt: string;
};

export type WebinarRegistration = {
  id: string;
  contactId: string;
  webinarSessionId: string;
  confirmationTokenHash: string;
  registeredAt: string;
  registrationStatus: RegistrationStatus;
  attendanceStatus: AttendanceStatus;
  confirmationEmailStatus: CommunicationStatus;
  calendarActionStatus: string | null;
  specialOfferStatus: SpecialOfferStatus;
  applicationStatus: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  landingPage: string | null;
  referrer: string | null;
  clickIdentifiers: Record<string, string> | null;
  zoomRegistrantId: string | null;
  zoomJoinUrl: string | null;
  crmSyncStatus: string | null;
  acSyncStatus: string | null;
  zoomSyncStatus: string | null;
  watchMinutes: number;
  reachedOffer: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Order = {
  id: string;
  contactId: string;
  webinarRegistrationId: string | null;
  productId: string;
  paymentProvider: string;
  providerOrderId: string | null;
  currency: string;
  grossAmount: number;
  refundedAmount: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductEntitlement = {
  id: string;
  contactId: string;
  productId: string;
  providerEntitlementId: string | null;
  accessStatus: "active" | "revoked" | "pending";
  grantedAt: string | null;
  revokedAt: string | null;
};

export type FunnelEvent = {
  id: string;
  eventName: string;
  anonymousSessionId: string | null;
  contactId: string | null;
  webinarRegistrationId: string | null;
  eventId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type ScheduledCommunication = {
  id: string;
  contactId: string;
  webinarRegistrationId: string;
  channel: "email" | "sms";
  messageType: string;
  scheduledAt: string;
  status: CommunicationStatus;
  providerMessageId: string | null;
  attemptCount: number;
  sentAt: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PublicSession = {
  id: string;
  title: string;
  slug: string;
  scheduledStartAt: string;
  timezone: string;
  durationMinutes: number;
  status: SessionStatus;
  registrationOpen: boolean;
  isLive: boolean;
  displayDate: string;
  displayTime: string;
  displayDateTime: string;
};

export type Attribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  landingPage?: string;
  referrer?: string;
  clickIdentifiers?: Record<string, string>;
  anonymousSessionId?: string;
};
