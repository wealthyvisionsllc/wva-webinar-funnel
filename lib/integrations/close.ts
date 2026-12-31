import { normalizeEmail } from "@/lib/identity";

type CloseLead = {
  id: string;
  contacts?: { id: string; emails?: { email: string }[] }[];
};

const leadFieldIds: Record<string, string> = {
  "Lead Source": "cf_eS1BmEnHwhaqZP3coq76zdzuhVcZwqQZUMo3VlUGYUu",
  "Funnel Type": "cf_oqGE51piWfwZZEgSuN30VvzhnBKQYkEqgnpV7T2voSO",
};

function auth() {
  const key = process.env.CLOSE_API_KEY;
  if (!key) return null;
  return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
}

async function closeFetch(path: string, init: RequestInit = {}) {
  const authorization = auth();
  if (!authorization) throw new Error("Close is not configured");
  const response = await fetch(`https://api.close.com/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`Close ${path} returned ${response.status}`);
  if (response.status === 204) return {};
  return response.json();
}

async function searchLeadByEmail(email: string) {
  const normalized = normalizeEmail(email);
  const query = encodeURIComponent(`email_address:"${normalized}"`);
  const data = await closeFetch(`/lead/?query=${query}&_limit=5`);
  const leads = (data.data as CloseLead[] | undefined) || [];
  const matched =
    leads.find((lead) =>
      lead.contacts?.some((contact) => contact.emails?.some((item) => normalizeEmail(item.email) === normalized)),
    ) ||
    leads[0] ||
    null;
  if (matched) return matched;
  const contacts = await closeFetch(`/contact/?email=${encodeURIComponent(normalized)}&_limit=5`);
  const rows = (contacts.data as { lead_id?: string; emails?: { email: string }[] }[] | undefined) || [];
  const contact = rows.find((row) => row.emails?.some((item) => normalizeEmail(item.email) === normalized));
  return contact?.lead_id ? { id: contact.lead_id } : null;
}

export async function findLeadByEmail(email: string) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const lead = await searchLeadByEmail(email);
    if (lead) return lead;
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return null;
}

export function closeConfigured() {
  return Boolean(process.env.CLOSE_API_KEY);
}

export async function upsertLead(input: {
  email: string;
  name?: string;
  phone?: string;
  description?: string;
  source?: string;
}) {
  if (!auth()) return { ok: false as const, skipped: true, error: "Close is not configured" };
  const email = normalizeEmail(input.email);
  const existing = await findLeadByEmail(email);
  const custom: Record<string, unknown> = {
    [`custom.${leadFieldIds["Funnel Type"]}`]: ["Webby"],
  };
  if (input.source) custom[`custom.${leadFieldIds["Lead Source"]}`] = input.source;

  if (existing) {
    await closeFetch(`/lead/${existing.id}/`, {
      method: "PUT",
      body: JSON.stringify({
        ...(input.name ? { name: input.name } : {}),
        ...custom,
      }),
    });
    return { ok: true as const, leadId: existing.id, created: false };
  }

  const created = await closeFetch("/lead/", {
    method: "POST",
    body: JSON.stringify({
      name: input.name || email,
      ...(input.description ? { description: input.description } : {}),
      ...custom,
      contacts: [
        {
          name: input.name || email,
          emails: [{ email, type: "office" }],
          ...(input.phone ? { phones: [{ phone: input.phone, type: "mobile" }] } : {}),
        },
      ],
    }),
  });
  return { ok: true as const, leadId: created.id as string, created: true };
}

export async function addLeadNote(leadId: string, note: string) {
  await closeFetch("/activity/note/", { method: "POST", body: JSON.stringify({ lead_id: leadId, note }) });
}
