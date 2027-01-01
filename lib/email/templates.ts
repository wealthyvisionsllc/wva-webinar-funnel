import { webinarDefaults } from "@/config/app";
import { siteUrl } from "@/lib/env";
import { formatEasternDate, formatEasternTime } from "@/lib/webinar/timezone";
import type { Contact, WebinarSession } from "@/types/funnel";

export type EmailTemplate = { subject: string; text: string };

function footer() {
  return `Wealthy Visions Academy
Abel Melendez
7320 Buffaloe Rd #104, Raleigh, NC 27604

You are receiving this because you registered for the live masterclass.
Manage preferences: ${siteUrl()}/privacy

Trading involves substantial risk of loss. This is education, not a promise of results.`;
}

function sessionLines(session: WebinarSession, accessUrl: string) {
  return `Date: ${formatEasternDate(session.scheduledStartAt, session.timezone)}
Time: ${formatEasternTime(session.scheduledStartAt, session.timezone)}
Access: ${accessUrl}`;
}

export function confirmationEmail(contact: Contact, session: WebinarSession, accessUrl: string): EmailTemplate {
  return {
    subject: "You're registered for Sunday's masterclass",
    text: `Hey ${contact.firstName},

Your seat is saved for ${webinarDefaults.title}.

${sessionLines(session, accessUrl)}

Come ready to work on structure, discipline, and a process you can repeat. No purchase is required to attend.

Add it to your calendar from the confirmation page, and join from the access link when we go live.

See you Sunday,
Abel

${footer()}`,
  };
}

export function reminderEmail(
  contact: Contact,
  session: WebinarSession,
  accessUrl: string,
  kind: "reminder_24h" | "reminder_3h" | "reminder_1h" | "reminder_15m" | "live_now",
): EmailTemplate {
  const copy = {
    reminder_24h: {
      subject: "Tomorrow at 8 PM ET: your masterclass seat",
      lead: "This is a reminder that your live masterclass is tomorrow.",
    },
    reminder_3h: {
      subject: "Three hours until the masterclass",
      lead: "We start in about three hours.",
    },
    reminder_1h: {
      subject: "One hour until we go live",
      lead: "We start in about one hour.",
    },
    reminder_15m: {
      subject: "We start in 15 minutes",
      lead: "The masterclass starts in about 15 minutes.",
    },
    live_now: {
      subject: "We're live now",
      lead: "The masterclass is live. Join when you are ready.",
    },
  }[kind];

  return {
    subject: copy.subject,
    text: `Hey ${contact.firstName},

${copy.lead}

${sessionLines(session, accessUrl)}

Bring a notebook. We will cover market structure, psychology, and risk through the ICE Method.

See you soon,
Abel

${footer()}`,
  };
}

export function courseBuyerEmail(contact: Contact, accessUrl: string | null): EmailTemplate {
  return {
    subject: "Your ICE Method Trading Playbook",
    text: `Hey ${contact.firstName},

Thank you for picking up the ICE Method Trading Playbook. Your webinar seat is unchanged.

${accessUrl ? `Playbook access: ${accessUrl}` : "Playbook access details will follow from Whop."}

Work through the material at a pace that fits your responsibilities. The playbook is education, not a promise of trading results.

Abel

${footer()}`,
  };
}
