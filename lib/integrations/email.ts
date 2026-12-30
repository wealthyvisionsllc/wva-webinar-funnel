import { allowLiveEmail, siteUrl } from "@/lib/env";
import { formatEasternDateTime } from "@/lib/webinar/timezone";
import { googleCalendarUrl } from "@/lib/calendar";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

// IDs verified against WVA's existing webinar list and fields. Do not create or
// subscribe to arbitrary lists, or mark a provider handoff as a delivered email.
const FIELD = { session: 23, date: 24, registration: 25, replay: 26, datetime: 43, display: 44, join: 45, calendar: 46, remind24: 47, remind3: 48, remind1: 49, remind15: 50, live: 51 };
const REGISTRATION_TAG = "127";
const MASTER_LIST = "3";

type AcResult = { ok: boolean; skipped?: boolean; error?: string; contactId?: string };
type AcRow = { id?: string; tag?: string; list?: string; status?: string | number; field?: string; value?: string };
async function ac<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const base = process.env.ACTIVECAMPAIGN_URL;
  const key = process.env.ACTIVECAMPAIGN_API_KEY;
  if (!base || !key || new URL(base).protocol !== "https:") throw new Error("ActiveCampaign not configured");
  const response = await fetch(`${new URL(base).origin}/api/3${path}`, {
    method, headers: { "Api-Token": key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!response.ok) throw new Error(`ActiveCampaign returned ${response.status}`);
  return response.status === 204 ? ({} as T) : await response.json() as T;
}

export function registrationAccessUrl(token: string, destination: "live" | "replay" = "live") {
  const url = new URL("/api/access", siteUrl());
  url.searchParams.set("token", token);
  url.searchParams.set("destination", destination);
  return url.toString();
}

export async function syncRegistrationEmail(input: { contact: Contact; registration: WebinarRegistration; session: WebinarSession; token: string }): Promise<AcResult> {
  if (!allowLiveEmail()) return { ok: true, skipped: true };
  // Existing AC automations are marketing emails, not an independent transactional service.
  if (!input.contact.emailMarketingConsent) return { ok: true, skipped: true };
  try {
    const { contact, session, token } = input;
    const list = process.env.ACTIVECAMPAIGN_LIST_ID || "10";
    const synced = await ac<{contact?: {id?: string}}>("/contact/sync", "POST", { contact: { email: contact.normalizedEmail, firstName: contact.firstName, ...(contact.phone ? { phone: contact.phone } : {}) } });
    const id = synced.contact?.id;
    if (!id) throw new Error("ActiveCampaign contact ID missing");
    const memberships = (await ac<{contactLists: AcRow[]}>(`/contacts/${id}/contactLists`)).contactLists || [];
    if (memberships.some(row => [list, MASTER_LIST].includes(String(row.list)) && ["2", "3"].includes(String(row.status)))) return { ok: true, skipped: true };
    // Prevent overwriting an earlier session's active reminder context. Repeat registrations require
    // session-specific enrollment / cleanup in the automation configuration before activation.
    const fields = (await ac<{fieldValues: AcRow[]}>(`/contacts/${id}/fieldValues`)).fieldValues || [];
    const existingSession = fields.find(row => String(row.field) === String(FIELD.session))?.value;
    const tags = (await ac<{contactTags: AcRow[]}>(`/contacts/${id}/contactTags`)).contactTags || [];
    if (tags.some(row => String(row.tag) === REGISTRATION_TAG) && existingSession !== session.id) throw new Error("Existing webinar tag requires session rollover review");
    const start = new Date(session.scheduledStartAt);
    const values: Record<number,string> = {
      [FIELD.session]: session.id, [FIELD.date]: start.toISOString().slice(0, 10), [FIELD.registration]: new URL("/", siteUrl()).toString(),
      [FIELD.replay]: registrationAccessUrl(token, "replay"), [FIELD.datetime]: start.toISOString(),
      [FIELD.display]: formatEasternDateTime(session.scheduledStartAt, session.timezone), [FIELD.join]: registrationAccessUrl(token),
      [FIELD.calendar]: googleCalendarUrl(session), [FIELD.remind24]: new Date(+start - 86400000).toISOString(),
      [FIELD.remind3]: new Date(+start - 10800000).toISOString(), [FIELD.remind1]: new Date(+start - 3600000).toISOString(),
      [FIELD.remind15]: new Date(+start - 900000).toISOString(), [FIELD.live]: start.toISOString(),
    };
    // Write personalization BEFORE any trigger so the first email sees the right values.
    for (const [field, value] of Object.entries(values)) {
      const prior = fields.find(row => String(row.field) === field);
      if (prior?.value === value) continue;
      await ac(prior?.id ? `/fieldValues/${prior.id}` : "/fieldValues", prior?.id ? "PUT" : "POST", { fieldValue: { contact: id, field, value } });
    }
    if (!memberships.some(row => String(row.list) === list && String(row.status) === "1")) await ac("/contactLists", "POST", { contactList: { contact: id, list, status: 1 } });
    if (!tags.some(row => String(row.tag) === REGISTRATION_TAG)) await ac("/contactTags", "POST", { contactTag: { contact: id, tag: REGISTRATION_TAG } });
    return { ok: true, contactId: id };
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "ActiveCampaign sync failed" }; }
}

const REMINDER_TAGS: Record<string,string> = { reminder_24h:"143", reminder_3h:"144", reminder_1h:"145", reminder_15m:"146", live_now:"147", no_show:"131", left_before_offer:"132", offer_reached:"129" };
export async function syncWebinarBehavior(input:{email:string;sessionId:string;messageType:string}):Promise<AcResult> {
  if (!allowLiveEmail()) return {ok:true,skipped:true};
  const tag=REMINDER_TAGS[input.messageType];
  if (!tag) return {ok:false,error:"Unsupported behavior"};
  try {
    const found=await ac<{contacts:{id:string;email:string}[]}>(`/contacts?email=${encodeURIComponent(input.email)}`);
    const contact=found.contacts.find(row=>row.email.trim().toLowerCase()===input.email.trim().toLowerCase());
    if (!contact) throw new Error("ActiveCampaign contact not found");
    const list=process.env.ACTIVECAMPAIGN_LIST_ID||"10";
    const memberships=(await ac<{contactLists:AcRow[]}>(`/contacts/${contact.id}/contactLists`)).contactLists||[];
    if (!memberships.some(row=>String(row.list)===list&&String(row.status)==="1")||memberships.some(row=>[list,MASTER_LIST].includes(String(row.list))&&["2","3"].includes(String(row.status)))) return {ok:true,skipped:true};
    const fields=(await ac<{fieldValues:AcRow[]}>(`/contacts/${contact.id}/fieldValues`)).fieldValues||[];
    if (fields.find(row=>String(row.field)===String(FIELD.session))?.value!==input.sessionId) return {ok:true,skipped:true};
    const tags=(await ac<{contactTags:AcRow[]}>(`/contacts/${contact.id}/contactTags`)).contactTags||[];
    if (!tags.some(row=>String(row.tag)===tag)) await ac("/contactTags","POST",{contactTag:{contact:contact.id,tag}});
    return {ok:true,contactId:contact.id};
  } catch(error){return {ok:false,error:error instanceof Error?error.message:"ActiveCampaign behavior failed"};}
}
