import { reminderOffsetsMinutes } from "@/config/app";

export type ReminderEligibility = {
  type: (typeof reminderOffsetsMinutes)[number]["type"];
  tag: string;
  field: string;
  sendAt: Date;
  eligible: boolean;
};

const reminderTags: Record<string, { tag: string; field: string }> = {
  reminder_24h: { tag: "webinar:remind-24h", field: "webinar_remind_24h_at" },
  reminder_3h: { tag: "webinar:remind-3h", field: "webinar_remind_3h_at" },
  reminder_1h: { tag: "webinar:remind-1h", field: "webinar_remind_1h_at" },
  reminder_15m: { tag: "webinar:remind-15m", field: "webinar_remind_15m_at" },
  live_now: { tag: "webinar:live-now", field: "webinar_live_at" },
};

export function reminderEligibility(sessionStartIso: string, now = new Date()): ReminderEligibility[] {
  const start = new Date(sessionStartIso).getTime();
  return reminderOffsetsMinutes.map((item) => {
    const sendAt = new Date(start - item.minutesBefore * 60_000);
    const meta = reminderTags[item.type];
    return {
      type: item.type,
      tag: meta.tag,
      field: meta.field,
      sendAt,
      // Session reminders are transactional. Marketing consent does not gate them.
      eligible: sendAt.getTime() > now.getTime(),
    };
  });
}

export function nurtureEligible(sessionStartIso: string, now = new Date(), emailConsent = true) {
  return emailConsent && new Date(sessionStartIso).getTime() - now.getTime() > 24 * 60 * 60_000;
}

export function formatAcDateTime(iso: string, timeZone = "America/New_York") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value || "00";
  return `${read("year")}-${read("month")}-${read("day")} ${read("hour")}:${read("minute")}:${read("second")}`;
}
