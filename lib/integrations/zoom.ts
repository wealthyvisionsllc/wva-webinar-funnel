import { liveProviderEnabled } from "@/lib/runtime-scope";
import { getAdminDb } from "@/lib/db/client";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

type ZoomRegistration = { registrant_id: string; join_url: string; provider_event_id: string; occurrence_id: string | null };
export async function getZoomRegistration(registrationId: string): Promise<ZoomRegistration | null> {
  const {data,error} = await getAdminDb().from("webinar_provider_registrations").select("registrant_id,join_url,provider_event_id,occurrence_id").eq("registration_id",registrationId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function provisionZoomRegistration(input: {contact: Contact; registration: WebinarRegistration; session: WebinarSession}): Promise<ZoomRegistration | null> {
  if (!liveProviderEnabled("ALLOW_LIVE_ZOOM") || input.session.provider !== "zoom") return null;
  const previous = await getZoomRegistration(input.registration.id);
  if (previous) return previous;
  const id = input.session.providerEventId;
  const occurrence = input.session.secureAccessConfiguration?.occurrenceId;
  if (!id || !/^\d+$/.test(id) || (occurrence != null && typeof occurrence !== "string")) throw new Error("Zoom session mapping missing");
  const {ZOOM_ACCOUNT_ID: account, ZOOM_CLIENT_ID: client, ZOOM_CLIENT_SECRET: secret} = process.env;
  if (!account || !client || !secret) throw new Error("Zoom credentials missing");
  const auth = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(account)}`, {method:"POST",headers:{Authorization:`Basic ${Buffer.from(`${client}:${secret}`).toString("base64")}`},signal:AbortSignal.timeout(8000),cache:"no-store"});
  if (!auth.ok) throw new Error(`Zoom token request failed ${auth.status}`);
  const {access_token} = await auth.json();
  if (typeof access_token !== "string") throw new Error("Zoom access token missing");
  const url = new URL(`https://api.zoom.us/v2/webinars/${id}/registrants`);
  if (occurrence) url.searchParams.set("occurrence_ids",occurrence);
  const res = await fetch(url, {method:"POST",headers:{Authorization:`Bearer ${access_token}`,"Content-Type":"application/json"},body:JSON.stringify({email:input.contact.normalizedEmail,first_name:input.contact.firstName,last_name:"",auto_approve:true}),signal:AbortSignal.timeout(8000),cache:"no-store"});
  if (!res.ok) throw new Error(`Zoom registration failed ${res.status}`);
  const result = await res.json();
  if (typeof result.registrant_id !== "string" || typeof result.join_url !== "string" || new URL(result.join_url).protocol !== "https:") throw new Error("Zoom registration pending or missing join URL");
  const row = { registration_id:input.registration.id,webinar_session_id:input.session.id,provider:"zoom",provider_event_id:id,occurrence_id:occurrence || null,registrant_id:result.registrant_id,join_url:result.join_url };
  const {error} = await getAdminDb().from("webinar_provider_registrations").upsert(row,{onConflict:"registration_id",ignoreDuplicates:true});
  if (error) throw error;
  return getZoomRegistration(input.registration.id);
}
