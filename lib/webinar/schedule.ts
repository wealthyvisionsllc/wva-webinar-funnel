import { webinarDefaults } from "@/config/app";
import type { PublicSession, SessionStatus, WebinarSession } from "@/types/funnel";
import {
  addCalendarDays,
  formatEasternDate,
  formatEasternDateTime,
  formatEasternTime,
  getZonedParts,
  weekdayIndex,
  zonedLocalToUtc,
} from "@/lib/webinar/timezone";

export type ScheduleConfig = {
  weekday: number;
  hour: number;
  minute: number;
  timezone: string;
  durationMinutes: number;
  registrationCutoffMinutes: number;
  lateRegistration: "assign_next" | "allow_during_live";
};

export const defaultSchedule: ScheduleConfig = {
  weekday: webinarDefaults.weekday,
  hour: webinarDefaults.hour,
  minute: webinarDefaults.minute,
  timezone: webinarDefaults.timezone,
  durationMinutes: webinarDefaults.durationMinutes,
  registrationCutoffMinutes: webinarDefaults.registrationCutoffMinutes,
  lateRegistration: webinarDefaults.lateRegistration,
};

export function nextWeeklyStarts(from: Date, count: number, config: ScheduleConfig = defaultSchedule) {
  const parts = getZonedParts(from, config.timezone);
  const currentWeekday = weekdayIndex(parts.weekday);
  let daysUntil = (config.weekday - currentWeekday + 7) % 7;
  const starts: Date[] = [];
  let cursor = { year: parts.year, month: parts.month, day: parts.day };

  const firstCandidate = zonedLocalToUtc(
    cursor.year,
    cursor.month,
    cursor.day,
    config.hour,
    config.minute,
    config.timezone,
  );
  if (daysUntil === 0 && firstCandidate.getTime() <= from.getTime()) {
    daysUntil = 7;
  }
  cursor = addCalendarDays(cursor.year, cursor.month, cursor.day, daysUntil);

  for (let i = 0; i < count; i += 1) {
    starts.push(
      zonedLocalToUtc(cursor.year, cursor.month, cursor.day, config.hour, config.minute, config.timezone),
    );
    cursor = addCalendarDays(cursor.year, cursor.month, cursor.day, 7);
  }
  return starts;
}

export function sessionWindow(session: Pick<WebinarSession, "scheduledStartAt" | "durationMinutes">) {
  const start = new Date(session.scheduledStartAt);
  const end = new Date(start.getTime() + session.durationMinutes * 60_000);
  return { start, end };
}

export function deriveSessionStatus(
  session: WebinarSession,
  now = new Date(),
  config: ScheduleConfig = defaultSchedule,
): SessionStatus {
  if (session.status === "canceled" || session.overrideKind === "canceled") return "canceled";
  if (session.status === "completed") return "completed";
  const { start, end } = sessionWindow(session);
  if (now >= end) return "completed";
  if (now >= start && now < end) return "live";
  const closesAt = session.registrationClosesAt
    ? new Date(session.registrationClosesAt)
    : new Date(start.getTime() - config.registrationCutoffMinutes * 60_000);
  if (now >= closesAt) return "registration_closed";
  if (session.registrationOpensAt && now < new Date(session.registrationOpensAt)) return "scheduled";
  return "registration_open";
}

export function isRegistrationOpen(session: WebinarSession, now = new Date(), config: ScheduleConfig = defaultSchedule) {
  const status = deriveSessionStatus(session, now, config);
  if (status === "registration_open") return true;
  if (status === "live" && config.lateRegistration === "allow_during_live") return true;
  return false;
}

export function toPublicSession(session: WebinarSession, now = new Date()): PublicSession {
  const status = deriveSessionStatus(session, now);
  return {
    id: session.id,
    title: webinarDefaults.title,
    slug: session.slug,
    scheduledStartAt: session.scheduledStartAt,
    timezone: session.timezone,
    durationMinutes: session.durationMinutes,
    status,
    registrationOpen: isRegistrationOpen(session, now),
    isLive: status === "live",
    displayDate: formatEasternDate(session.scheduledStartAt, session.timezone),
    displayTime: formatEasternTime(session.scheduledStartAt, session.timezone),
    displayDateTime: formatEasternDateTime(session.scheduledStartAt, session.timezone),
  };
}

export function slugForStart(start: Date, timeZone = defaultSchedule.timezone) {
  const parts = getZonedParts(start, timeZone);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `masterclass-${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}
