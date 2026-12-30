import { liveProviderEnabled } from "@/lib/runtime-scope";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

export type CrmSyncResult = { ok: boolean; provider: string; skipped?: boolean; error?: string; leadId?: string };
type Lead = { id: string; contacts?: { emails?: { email: string }[] }[]; custom?: Record<string, unknown>; [key: string]: unknown };
const FUNNEL_FIELD = "cf_oqGE51piWfwZZEgSuN30VvzhnBKQYkEqgnpV7T2voSO";
const SOURCE_FIELD = "cf_eS1BmEnHwhaqZP3coq76zdzuhVcZwqQZUMo3VlUGYUu";
async function close<T>(path: string, method = "GET", payload?: unknown): Promise<T> {
  const key = process.env.CLOSE_API_KEY;
  if (!key) throw new Error("Close is not configured");
  const response = await fetch(`https://api.close.com/api/v1${path}`, {
    method, headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`, "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload), signal: AbortSignal.timeout(9000), cache: "no-store",
  });
  if (!response.ok) throw new Error(`Close returned ${response.status}`);
  return await response.json() as T;
}
export async function syncRegistrationToCrm(input: { contact: Contact; registration: WebinarRegistration; session: WebinarSession }): Promise<CrmSyncResult> {
  // CRM writes may launch Close workflows independently of email settings.
  if (!liveProviderEnabled("ALLOW_LIVE_CRM")) return { ok: true, provider: "close", skipped: true };
  try {
    const { contact, registration, session } = input;
    const email = contact.normalizedEmail;
    const query = encodeURIComponent(`email_address:"${email.replace(/["\\]/g, "")}"`);
    const result = await close<{data: Lead[]}>(`/lead/?query=${query}&_limit=100`);
    const matched = result.data.filter(lead => lead.contacts?.some(c => c.emails?.some(e => e.email.toLowerCase().trim() === email)));
    if (matched.length > 1) throw new Error("Multiple Close leads match email; review required");
    if (result.data.length && !matched.length) throw new Error("Close search returned ambiguous results; review required");
    const existing = matched[0];
    const oldFunnel = existing?.[`custom.${FUNNEL_FIELD}`] ?? existing?.custom?.[FUNNEL_FIELD];
    // Preserve original funnel and sales stage; add Webby to multi-choice attribution.
    const choices = Array.isArray(oldFunnel) ? oldFunnel.filter(x => typeof x === "string") : typeof oldFunnel === "string" ? [oldFunnel] : [];
    const custom = { [`custom.${FUNNEL_FIELD}`]: [...new Set([...choices, "Webby"])] };
    if (existing) {
      await close(`/lead/${existing.id}/`, "PUT", custom);
      return { ok: true, provider: "close", leadId: existing.id };
    }
    const created = await close<Lead>("/lead/", "POST", {
      name: contact.firstName,
      description: `WVA webinar registration · ${session.scheduledStartAt} · Registration ${registration.id}`,
      ...custom, [`custom.${SOURCE_FIELD}`]: registration.utmSource || contact.originalSource || "Webinar",
      contacts: [{ name: contact.firstName, emails: [{ email, type: "home" }], ...(contact.phone ? { phones: [{ phone: contact.phone, type: "mobile" }] } : {}) }],
    });
    return { ok: true, provider: "close", leadId: created.id };
  } catch (error) { return { ok: false, provider: "close", error: error instanceof Error ? error.message : "CRM error" }; }
}
