import { webinarDefaults } from "@/config/app";
import { siteUrl } from "@/lib/env";
import type { WebinarSession } from "@/types/funnel";

function stamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function calendarDetails(session: WebinarSession) {
  const start = new Date(session.scheduledStartAt);
  const end = new Date(start.getTime() + session.durationMinutes * 60_000);
  const title = `Live Masterclass: ${webinarDefaults.title}`;
  const details = `Join the live masterclass, ${webinarDefaults.title}. Access: ${siteUrl()}/live`;
  const location = `${siteUrl()}/live`;
  return { start, end, title, details, location };
}

export function googleCalendarUrl(session: WebinarSession) {
  const { start, end, title, details, location } = calendarDetails(session);
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", title);
  url.searchParams.set("dates", `${stamp(start)}/${stamp(end)}`);
  url.searchParams.set("details", details);
  url.searchParams.set("location", location);
  return url.toString();
}

export function outlookCalendarUrl(session: WebinarSession) {
  const { start, end, title, details, location } = calendarDetails(session);
  const url = new URL("https://outlook.live.com/calendar/0/deeplink/compose");
  url.searchParams.set("path", "/calendar/action/compose");
  url.searchParams.set("rru", "addevent");
  url.searchParams.set("subject", title);
  url.searchParams.set("startdt", start.toISOString());
  url.searchParams.set("enddt", end.toISOString());
  url.searchParams.set("body", details);
  url.searchParams.set("location", location);
  return url.toString();
}

export function icsFile(session: WebinarSession) {
  const { start, end, title, details, location } = calendarDetails(session);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wealthy Visions Academy//Masterclass//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${session.id}@wealthyvisions.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${details}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
