#!/usr/bin/env node
/**
 * Read-only list of January 3, 2027 8:00 PM ET registrations missing reminder tags.
 * Does not write to Supabase or ActiveCampaign. Refuses --apply.
 *
 * Usage:
 *   node --env-file=.env.local scripts/list-missing-reminder-tags.mjs
 *
 * Or, while signed in as admin:
 *   GET /api/admin/reminder-backfill
 */

if (process.argv.includes("--apply")) {
  console.error("This script is read-only. It will not add reminder tags.");
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const acUrl = process.env.ACTIVECAMPAIGN_URL;
const acKey = process.env.ACTIVECAMPAIGN_API_KEY;
const listId = process.env.ACTIVECAMPAIGN_LIST_ID || "10";
const masterListId = process.env.ACTIVECAMPAIGN_MASTER_LIST_ID || "3";

if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase is not configured. Set the URL and service role key, or use GET /api/admin/reminder-backfill while signed in as admin.");
  process.exit(1);
}

const reminderOffsets = [
  { id: "143", minutesBefore: 24 * 60 },
  { id: "144", minutesBefore: 3 * 60 },
  { id: "145", minutesBefore: 60 },
  { id: "146", minutesBefore: 15 },
  { id: "147", minutesBefore: 0 },
];

async function supabase(path) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
    },
  });
  if (!response.ok) throw new Error(`Supabase ${path} returned ${response.status}`);
  return response.json();
}

async function ac(path) {
  if (!acUrl || !acKey) return null;
  const response = await fetch(`${new URL(acUrl).origin}/api/3${path}`, {
    headers: { "Api-Token": acKey },
  });
  if (!response.ok) throw new Error(`ActiveCampaign ${path} returned ${response.status}`);
  return response.json();
}

const sessions = await supabase(
  "webinar_sessions?select=id,scheduled_start_at,title&scheduled_start_at=gte.2027-01-04T00:00:00.000Z&scheduled_start_at=lt.2027-01-04T02:00:00.000Z&order=scheduled_start_at.asc",
);
const session =
  sessions.find((row) => new Date(row.scheduled_start_at).toISOString() === "2027-01-04T01:00:00.000Z") || sessions[0];
if (!session) {
  console.log(JSON.stringify({ readOnly: true, session: null, rows: [] }, null, 2));
  process.exit(0);
}

const start = Date.parse(session.scheduled_start_at);
const now = Date.now();
const expected = reminderOffsets.filter((item) => start - item.minutesBefore * 60_000 > now).map((item) => item.id);
const registrations = await supabase(
  `webinar_registrations?select=id,contacts(email,ac_contact_id,email_marketing_consent)&webinar_session_id=eq.${session.id}`,
);

const rows = [];
for (const registration of registrations) {
  const contact = registration.contacts || {};
  let acContactId = contact.ac_contact_id || null;
  if (!acContactId && contact.email && acUrl && acKey) {
    const found = await ac(`/contacts?email=${encodeURIComponent(String(contact.email).trim().toLowerCase())}`);
    acContactId = found?.contacts?.[0]?.id || null;
  }
  const tagRows = acContactId ? await ac(`/contacts/${acContactId}/contactTags`) : null;
  const tagIds = (tagRows?.contactTags || []).map((row) => String(row.tag || ""));
  const listRows = acContactId ? await ac(`/contacts/${acContactId}/contactLists`) : null;
  const lists = (listRows?.contactLists || []).map((row) => ({ list: String(row.list || ""), status: String(row.status ?? "") }));
  const list10 = lists.find((row) => row.list === listId);
  const unsubscribed = lists.some((row) => (row.list === listId || row.list === masterListId) && (row.status === "2" || row.status === "3"));
  const missingTags = expected.filter((id) => !tagIds.includes(id));
  if (!missingTags.length && acContactId) continue;
  rows.push({
    email: contact.email || "",
    registrationId: registration.id,
    acContactId,
    emailMarketingConsent: Boolean(contact.email_marketing_consent),
    list10Status: list10?.status || null,
    unsubscribed,
    missingTags,
  });
}

console.log(
  JSON.stringify(
    {
      readOnly: true,
      note: "No tags were added.",
      session: { id: session.id, start: session.scheduled_start_at, title: session.title },
      expectedTags: expected,
      rows,
    },
    null,
    2,
  ),
);
