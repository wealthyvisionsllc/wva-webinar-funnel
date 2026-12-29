import { normalizeEmail } from "@/lib/identity";

export const AC_TAGS = {
  webinarRegistered: "webinar:registered",
  webinarAttended: "webinar:attended",
  webinarOffer: "webinar:offer-reached",
  webinarNoShow: "webinar:no-show",
  webinarLeftBeforeOffer: "webinar:left-before-offer",
  purchaseBasics: "purchase:basics",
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
  "client:vip-onboarding": "133",
  "purchase:basics": "134",
};

const CLIENT_TAG_IDS = ["105", "118", "133"];
const GUARDED = new Set<string>([
  AC_TAGS.webinarRegistered,
  AC_TAGS.webinarAttended,
  AC_TAGS.webinarOffer,
  AC_TAGS.webinarNoShow,
  AC_TAGS.webinarLeftBeforeOffer,
]);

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

export async function contactTagIds(contactId: string) {
  const data = await ac(`/contacts/${contactId}/contactTags`);
  const rows = (data.contactTags as { tag?: string }[] | undefined) || [];
  return rows.map((row) => String(row.tag || "")).filter(Boolean);
}

export async function addTag(contactId: string, name: string) {
  const tag = AC_TAG_IDS[name];
  if (!tag) throw new Error(`Unknown ActiveCampaign tag ${name}`);
  if (GUARDED.has(name)) {
    const ids = await contactTagIds(contactId);
    if (CLIENT_TAG_IDS.some((id) => ids.includes(id))) {
      console.info("[AC_TAG_SKIP]", JSON.stringify({ contactId, tag: name, reason: "client-tag" }));
      return false;
    }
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
  const list = process.env.ACTIVECAMPAIGN_LIST_ID;
  if (!list) return false;
  if (!(await maySubscribe(contactId))) return false;
  await ac("/contactLists", {
    method: "POST",
    body: JSON.stringify({ contactList: { list, contact: contactId, status: 1 } }),
  });
  return true;
}

export async function recordWebinarContact(input: {
  email: string;
  firstName?: string;
  phone?: string;
  subscribe: boolean;
  tags?: string[];
  fields?: Record<string, string>;
}) {
  if (!acConfigured()) return { ok: false as const, skipped: true, error: "ActiveCampaign is not configured" };
  const contactId = await syncContact(input);
  if (input.subscribe) await addToWebinarList(contactId);
  for (const tag of input.tags || []) await addTag(contactId, tag);
  const fieldIds: Record<string, string> = {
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
    "webinar:watch-minutes": "3",
  };
  if (input.fields) {
    const existing = await ac(`/contacts/${contactId}/fieldValues`);
    const rows = (existing.fieldValues as { field: string; value: string }[] | undefined) || [];
    const byId = Object.fromEntries(rows.map((row) => [String(row.field), row.value]));
    for (const [title, value] of Object.entries(input.fields)) {
      const id = fieldIds[title];
      if (!id || !value) continue;
      if (title.startsWith("first_") && byId[id]) continue;
      await setField(contactId, id, value);
    }
  }
  return { ok: true as const, contactId };
}
