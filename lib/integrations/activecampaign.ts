import { normalizeEmail } from "@/lib/identity";

export const AC_TAGS = {
  webinarRegistered: "webinar:registered",
  webinarAttended: "webinar:attended",
  webinarOffer: "webinar:offer-reached",
  webinarNoShow: "webinar:no-show",
  webinarLeftBeforeOffer: "webinar:left-before-offer",
  webinarRemind24h: "webinar:remind-24h",
  webinarRemind3h: "webinar:remind-3h",
  webinarRemind1h: "webinar:remind-1h",
  webinarRemind15m: "webinar:remind-15m",
  webinarLiveNow: "webinar:live-now",
  webinarNurture: "webinar:nurture",
  replayClicked: "replay:link-clicked",
  webinarApplied: "webinar:applied",
  purchaseBasics: "purchase:basics",
  purchasePlaybook: "purchase:ice-playbook",
  activeMember: "Active Community Member",
  closedWon: "funnel:closed-won",
  vipOnboarding: "client:vip-onboarding",
} as const;

export const AC_TAG_IDS: Record<string, string> = {
  "Active Community Member": "105",
  "funnel:closed-won": "118",
  "webinar:registered": "127",
  "webinar:attended": "128",
  "webinar:offer-reached": "129",
  "webinar:no-show": "131",
  "webinar:left-before-offer": "132",
  "replay:link-clicked": "142",
  "client:vip-onboarding": "133",
  "purchase:basics": "134",
  "purchase:ice-playbook": "149",
  "webinar:remind-24h": "143",
  "webinar:remind-3h": "144",
  "webinar:remind-1h": "145",
  "webinar:remind-15m": "146",
  "webinar:live-now": "147",
  "webinar:nurture": "148",
  "webinar:applied": "151",
};

export const AC_FIELD_IDS: Record<string, string> = {
  "webinar:watch-minutes": "3",
  first_utm_source: "4",
  first_utm_medium: "5",
  first_utm_campaign: "6",
  first_utm_content: "7",
  first_utm_term: "8",
  first_referrer: "9",
  first_landing_page: "10",
  first_funnel: "11",
  last_utm_source: "12",
  last_utm_medium: "13",
  last_utm_campaign: "14",
  last_utm_content: "15",
  last_utm_term: "16",
  last_referrer: "17",
  last_landing_page: "18",
  last_funnel: "19",
  webinar_session_id: "23",
  webinar_session_date: "24",
  webinar_registration_url: "25",
  webinar_replay_url: "26",
  webinar_occurrence_id: "27",
  webinar_join_time: "28",
  webinar_leave_time: "29",
  webinar_session_datetime: "43",
  webinar_session_datetime_et: "44",
  webinar_join_url: "45",
  webinar_calendar_url: "46",
  webinar_remind_24h_at: "47",
  webinar_remind_3h_at: "48",
  webinar_remind_1h_at: "49",
  webinar_remind_15m_at: "50",
  webinar_live_at: "51",
};

const CLIENT_TAG_IDS = ["105", "118", "133"];
const GUARDED = new Set<string>([
  AC_TAGS.webinarNurture,
  AC_TAGS.webinarAttended,
  AC_TAGS.webinarOffer,
  AC_TAGS.webinarNoShow,
  AC_TAGS.webinarLeftBeforeOffer,
]);

/** What a contact did at one session. Replaced when their next session is classified. */
export const OUTCOME_TAGS: string[] = [
  AC_TAGS.webinarAttended,
  AC_TAGS.webinarOffer,
  AC_TAGS.webinarNoShow,
  AC_TAGS.webinarLeftBeforeOffer,
  AC_TAGS.replayClicked,
];

export const REENTRY_TAGS: string[] = [
  AC_TAGS.webinarRegistered,
  AC_TAGS.webinarRemind24h,
  AC_TAGS.webinarRemind3h,
  AC_TAGS.webinarRemind1h,
  AC_TAGS.webinarRemind15m,
  AC_TAGS.webinarLiveNow,
  AC_TAGS.webinarNurture,
];

type Json = Record<string, unknown>;

export function acConfigured() {
  return Boolean(process.env.ACTIVECAMPAIGN_URL && process.env.ACTIVECAMPAIGN_API_KEY);
}

function apiRoot() {
  return `${new URL(process.env.ACTIVECAMPAIGN_URL!).origin}/api/3`;
}

function headers() {
  return { "Api-Token": process.env.ACTIVECAMPAIGN_API_KEY!, "Content-Type": "application/json" };
}

async function ac(path: string, init: RequestInit = {}) {
  const response = await fetch(`${apiRoot()}${path}`, {
    ...init,
    headers: { ...headers(), ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`ActiveCampaign ${path} returned ${response.status}`);
  if (response.status === 204) return {};
  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as Json;
}

export async function findContact(email: string) {
  const data = await ac(`/contacts?email=${encodeURIComponent(normalizeEmail(email))}`);
  const contacts = (data.contacts as { id: string; email: string }[] | undefined) || [];
  return contacts[0] || null;
}

export async function syncContact(input: { email: string; firstName?: string; phone?: string }) {
  const data = await ac("/contact/sync", {
    method: "POST",
    body: JSON.stringify({
      contact: {
        email: normalizeEmail(input.email),
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(input.phone ? { phone: input.phone } : {}),
      },
    }),
  });
  const contact = data.contact as { id?: string } | undefined;
  if (!contact?.id) throw new Error("Missing ActiveCampaign contact");
  return contact.id;
}

export async function contactTagRows(contactId: string) {
  const data = await ac(`/contacts/${contactId}/contactTags`);
  return ((data.contactTags as { id?: string; tag?: string }[] | undefined) || []).map((row) => ({
    id: String(row.id || ""),
    tag: String(row.tag || ""),
  }));
}

export async function contactTagIds(contactId: string) {
  return (await contactTagRows(contactId)).map((row) => row.tag).filter(Boolean);
}

export async function isClientContact(contactId: string) {
  const ids = await contactTagIds(contactId);
  return CLIENT_TAG_IDS.some((id) => ids.includes(id));
}

export async function removeTags(contactId: string, names: string[]) {
  const tags = names.map((name) => AC_TAG_IDS[name]).filter(Boolean);
  if (!tags.length) return;
  const rows = await contactTagRows(contactId);
  for (const row of rows.filter((item) => tags.includes(item.tag) && item.id)) {
    await ac(`/contactTags/${row.id}`, { method: "DELETE" });
  }
}

export async function addTag(contactId: string, name: string) {
  const tag = AC_TAG_IDS[name];
  if (!tag) throw new Error(`Unknown ActiveCampaign tag ${name}`);
  if (GUARDED.has(name) && (await isClientContact(contactId))) {
    console.info("[AC_TAG_SKIP]", JSON.stringify({ contactId, tag: name, reason: "client-tag" }));
    return false;
  }
  await ac("/contactTags", {
    method: "POST",
    body: JSON.stringify({ contactTag: { contact: contactId, tag } }),
  });
  return true;
}

export async function setField(contactId: string, fieldId: string, value: string) {
  if (!value) return;
  await ac("/fieldValues", {
    method: "POST",
    body: JSON.stringify({ fieldValue: { contact: contactId, field: fieldId, value } }),
  });
}

const BLOCKED_LIST_STATUSES = new Set(["2", "3"]);

export async function contactListStatuses(contactId: string) {
  const data = await ac(`/contacts/${contactId}/contactLists`);
  return ((data.contactLists as { list?: string; status?: string | number }[] | undefined) || []).map((row) => ({
    list: String(row.list || ""),
    status: String(row.status ?? ""),
  }));
}

export async function maySubscribe(contactId: string) {
  const funnelList = process.env.ACTIVECAMPAIGN_LIST_ID || "";
  const masterList = process.env.ACTIVECAMPAIGN_MASTER_LIST_ID || "3";
  const rows = await contactListStatuses(contactId);
  return !rows.some(
    (row) => (row.list === funnelList || row.list === masterList) && BLOCKED_LIST_STATUSES.has(row.status),
  );
}

export async function addToWebinarList(contactId: string) {
  // List membership is for delivery only. It is not a webinar registration.
  const list = process.env.ACTIVECAMPAIGN_LIST_ID;
  if (!list) return false;
  if (!(await maySubscribe(contactId))) return false;
  await ac("/contactLists", {
    method: "POST",
    body: JSON.stringify({ contactList: { list, contact: contactId, status: 1 } }),
  });
  return true;
}

export async function writeFields(contactId: string, fields: Record<string, string>) {
  const existing = await ac(`/contacts/${contactId}/fieldValues`);
  const rows = (existing.fieldValues as { field: string; value: string }[] | undefined) || [];
  const byId = Object.fromEntries(rows.map((row) => [String(row.field), row.value]));
  for (const [title, value] of Object.entries(fields)) {
    const id = AC_FIELD_IDS[title];
    if (!id || !value) continue;
    if (title.startsWith("first_") && byId[id]) continue;
    await setField(contactId, id, value);
  }
}

export async function recordWebinarContact(input: {
  email: string;
  firstName?: string;
  phone?: string;
  subscribe: boolean;
  tags?: string[];
  fields?: Record<string, string>;
  /** Removed before `tags` are added, so automations that start on them run again. */
  clearTags?: string[];
}) {
  if (!acConfigured()) return { ok: false as const, skipped: true, error: "ActiveCampaign is not configured" };
  const contactId = await syncContact(input);
  if (input.subscribe) await addToWebinarList(contactId);
  if (input.fields) await writeFields(contactId, input.fields);
  await removeTags(contactId, input.clearTags || []);
  for (const tag of input.tags || []) await addTag(contactId, tag);
  return { ok: true as const, contactId };
}

/** Sales follow-ups that ask people to apply: left before the offer, saw the offer, clicked the replay. */
const APPLY_FOLLOW_UPS = ["38", "39", "40"];

type Run = { id: string; automation: string; status: string };

/** Ends one applicant's sales follow-ups and cancels their waiting emails. */
async function endFollowUps(contactId: string) {
  const data = await ac(`/contacts/${contactId}/contactAutomations?limit=2500`);
  const runs = ((data.contactAutomations as Run[] | undefined) || []).filter(
    (run) => APPLY_FOLLOW_UPS.includes(String(run.automation)) && String(run.status) === "1",
  );
  // Checked here so a contact search that ignores its filter can't end other people's emails.
  if (!runs.length || !(await contactTagIds(contactId)).includes(AC_TAG_IDS[AC_TAGS.webinarApplied])) return 0;
  for (const run of runs) {
    await ac(`/contactAutomations/${run.id}`, {
      method: "PUT",
      body: JSON.stringify({ contactAutomation: { status: 2, completed: true } }),
    });
    const after = (await ac(`/contactAutomations/${run.id}`)).contactAutomation as Run | undefined;
    if (String(after?.status) !== "2") throw new Error(`Follow-up run ${run.id} is still active`);
  }
  return runs.length;
}

/**
 * Checks everyone tagged as an applicant. The first follow-up email waits at least
 * three hours, so running this on a schedule covers people who enter one after they applied.
 */
export async function endApplicantFollowUps() {
  const result = { checked: 0, ended: 0, errors: [] as string[] };
  if (!acConfigured()) return result;
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const data = await ac(
      `/contacts?tagid=${AC_TAG_IDS[AC_TAGS.webinarApplied]}&status=-1&limit=${pageSize}&offset=${offset}`,
    );
    const contacts = (data.contacts as { id: string }[] | undefined) || [];
    for (const contact of contacts) {
      result.checked += 1;
      try {
        result.ended += await endFollowUps(contact.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : "unknown";
        console.error("follow_up_end_failed", message);
        result.errors.push(message);
      }
    }
    if (contacts.length < pageSize) return result;
  }
}

/** Tags an applicant so their sales follow-ups end. Never adds a new contact. */
export async function markApplied(email: string) {
  if (!acConfigured()) return false;
  const contact = await findContact(email);
  if (!contact) return false;
  await addTag(contact.id, AC_TAGS.webinarApplied);
  await endFollowUps(contact.id);
  return true;
}

export async function reenterConfirmation(email: string) {
  if (!acConfigured()) return { ok: false as const, skipped: true };
  const contact = await findContact(email);
  if (!contact) return { ok: false as const, skipped: true };
  await removeTags(contact.id, [AC_TAGS.webinarRegistered]);
  await addTag(contact.id, AC_TAGS.webinarRegistered);
  return { ok: true as const, contactId: contact.id };
}
