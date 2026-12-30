export const company = {
  name: "Wealthy Visions Academy",
  legalName: "Wealthy Visions LLC",
  founder: "Abel Melendez",
  email: "abel@wealthyvisions.com",
  address: "7320 Buffaloe Rd #104, Raleigh, NC 27604, United States",
  domain: "webinar.wealthyvisions.com",
} as const;

export const brand = {
  background: "#ffffff",
  secondary: "#f7f9fd",
  elevated: "#f2f6ff",
  emerald: "#1154ff",
  emeraldBright: "#2e6bff",
  text: "#ffffff",
  muted: "#c5d0dc",
  faint: "#8b9bb0",
  logoMark: "/logos/wva-mark.png",
  logoWordmark: "/logos/wva-wordmark.png",
  founderPortrait: "/images/founder/abel-park.webp",
  founderStory: "/images/founder/abel-suit.jpg",
  founderClose: "/images/founder/abel-suit-angle.jpg",
  founderCrowd: "/images/founder/abel-crowd.png",
  founderFilm: "/images/founder/film.webp",
  shareImage: "/images/share.jpg",
} as const;

export const webinarDefaults = {
  title: "Day Trading for Faith-Driven Individuals",
  subtitle: "A structured, faith-centered approach for adults with real responsibilities.",
  weekday: 0,
  hour: 20,
  minute: 0,
  timezone: "America/New_York",
  durationMinutes: 90,
  registrationCutoffMinutes: 0,
  lateRegistration: "assign_next" as "assign_next" | "allow_during_live",
  generateAhead: 8,
} as const;

export const offer = {
  productId: "wva-ice-method-playbook",
  whopProductId: "prod_q0vQ3puqE9gm8",
  name: "ICE Method Trading Playbook",
  priceMinor: 2700,
  currency: "USD",
  checkoutPlanId: "plan_JVQcto4rvr9Z5",
  checkoutUrl: "https://whop.com/checkout/plan_JVQcto4rvr9Z5",
  accessUrl: "https://whop.com/wealthy-visions-trading/ice-method-trading-playbook/",
  communityUrl: "https://whop.com/wealthy-visions-academy/free-community1/",
  applyUrl: "https://go.wealthyvisions.com/apply?utm_source=webinar&utm_medium=web&utm_campaign=sunday-masterclass",
} as const;

export const consent = {
  version: "2026-12-28",
  emailText:
    "I agree to receive educational emails from Wealthy Visions Academy. I can unsubscribe at any time.",
  smsText:
    "I agree to receive SMS reminders about this masterclass. Message and data rates may apply. Reply STOP to opt out.",
} as const;

export const reminderOffsetsMinutes = [
  { type: "reminder_24h", minutesBefore: 24 * 60 },
  { type: "reminder_3h", minutesBefore: 3 * 60 },
  { type: "reminder_1h", minutesBefore: 60 },
  { type: "reminder_15m", minutesBefore: 15 },
  { type: "live_now", minutesBefore: 0 },
] as const;

export const featureDefaults = {
  phoneField: true,
  attendeeResources: false,
  specialOfferVideo: false,
  confirmationVideo: false,
  testimonials: true,
} as const;
