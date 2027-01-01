import { getAdminDb } from "@/lib/db/client";
import { AC_TAG_IDS, contactListStatuses, contactTagIds, findContact } from "@/lib/integrations/activecampaign";
import { reminderEligibility } from "@/lib/webinar/reminders";

export const BACKFILL_SESSION_START = "2027-01-04T01:00:00.000Z";

const REMINDER_TAG_IDS = ["143", "144", "145", "146", "147"];

export type ReminderBackfillRow = {
  email: string;
  registrationId: string;
  acContactId: string | null;
  emailMarketingConsent: boolean;
  list10Status: string | null;
  unsubscribed: boolean;
  missingTags: string[];
};

export async function listMissingReminderTags(now = new Date()) {
  const db = getAdminDb();
  const { data: sessions, error: sessionError } = await db
    .from("webinar_sessions")
    .select("id, scheduled_start_at, title")
    .gte("scheduled_start_at", "2027-01-04T00:00:00.000Z")
    .lt("scheduled_start_at", "2027-01-04T02:00:00.000Z")
    .order("scheduled_start_at", { ascending: true });
  if (sessionError) throw sessionError;
  const session = (sessions || []).find((row) => new Date(row.scheduled_start_at).toISOString() === BACKFILL_SESSION_START) || sessions?.[0];
  if (!session) {
    return { session: null, rows: [] as ReminderBackfillRow[] };
  }

  const expected = reminderEligibility(session.scheduled_start_at, now)
    .filter((item) => item.eligible)
    .map((item) => AC_TAG_IDS[item.tag])
    .filter((id) => REMINDER_TAG_IDS.includes(id));

  const { data: registrations, error } = await db
    .from("webinar_registrations")
    .select("id, contacts(email, ac_contact_id, email_marketing_consent)")
    .eq("webinar_session_id", session.id);
  if (error) throw error;

  const listId = process.env.ACTIVECAMPAIGN_LIST_ID || "10";
  const rows: ReminderBackfillRow[] = [];
  for (const registration of registrations || []) {
    const contact = registration.contacts as unknown as {
      email?: string;
      ac_contact_id?: string | null;
      email_marketing_consent?: boolean;
    } | null;
    const email = contact?.email || "";
    let acContactId = contact?.ac_contact_id || null;
    if (!acContactId && email) {
      const found = await findContact(email).catch(() => null);
      acContactId = found?.id || null;
    }
    const tagIds = acContactId ? await contactTagIds(acContactId).catch(() => []) : [];
    const lists = acContactId ? await contactListStatuses(acContactId).catch(() => []) : [];
    const list10 = lists.find((row) => row.list === listId);
    const unsubscribed = lists.some((row) => (row.list === listId || row.list === (process.env.ACTIVECAMPAIGN_MASTER_LIST_ID || "3")) && (row.status === "2" || row.status === "3"));
    const missingTags = expected.filter((id) => !tagIds.includes(id));
    if (!missingTags.length && acContactId) continue;
    rows.push({
      email,
      registrationId: registration.id,
      acContactId,
      emailMarketingConsent: Boolean(contact?.email_marketing_consent),
      list10Status: list10?.status || null,
      unsubscribed,
      missingTags,
    });
  }

  return {
    session: { id: session.id, start: session.scheduled_start_at, title: session.title },
    expectedTags: expected,
    rows,
  };
}
