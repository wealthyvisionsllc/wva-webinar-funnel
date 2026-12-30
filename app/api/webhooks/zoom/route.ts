import { liveProviderEnabled } from "@/lib/runtime-scope";
import { createHmac,createHash } from "node:crypto";
import { getAdminDb } from "@/lib/db/client";
import { recordEvent } from "@/lib/db/repo";

import { verifyZoomSignature } from "@/lib/security/zoom-signature";

export async function POST(request:Request) {
  const secret = process.env.ZOOM_WEBHOOK_SECRET;
  if (!secret || !liveProviderEnabled("ALLOW_LIVE_ZOOM")) return Response.json({error:"Not configured"},{status:503});
  const raw = await request.text();
  if (raw.length > 200000) return Response.json({error:"Too large"},{status:413});
  let body; try { body=JSON.parse(raw); } catch { return Response.json({error:"Invalid JSON"},{status:400}); }
  if (body.event === "endpoint.url_validation" && typeof body.payload?.plainToken === "string") {
    const plainToken=body.payload.plainToken;
    return Response.json({plainToken,encryptedToken:createHmac("sha256",secret).update(plainToken).digest("hex")});
  }
  if (!verifyZoomSignature(raw,request.headers.get("x-zm-request-timestamp")||"",request.headers.get("x-zm-signature")||"",secret)) return Response.json({error:"Unauthorized"},{status:401});
  if (body.payload?.account_id !== process.env.ZOOM_ACCOUNT_ID) return Response.json({error:"Wrong account"},{status:403});
  const event=body.event;
  if (!["webinar.participant_joined","webinar.participant_left"].includes(event)) return Response.json({ok:true,ignored:true});
  const object=body.payload?.object;
  const registrant=object?.participant?.registrant_id;
  if (typeof registrant !== "string" || !object?.id) return Response.json({ok:true,unmatched:true});
  // Never guess an attendee from a name or email; restrict to exact Zoom registrant/session mapping.
  let query=getAdminDb().from("webinar_provider_registrations").select("registration_id,webinar_session_id").eq("provider_event_id",String(object.id)).eq("registrant_id",registrant);
  if (object.occurrence_id) query=query.eq("occurrence_id",String(object.occurrence_id));
  const {data,error}=await query.limit(2);
  if (error) return Response.json({error:"Lookup failed"},{status:503});
  if (data.length!==1) return Response.json({ok:true,unmatched:true});
  const registrationId=data[0].registration_id;
  const db=getAdminDb();
  const {data:registration,error:lookupError}=await db.from("webinar_registrations").select("id,contact_id,registration_status").eq("id",registrationId).maybeSingle();
  if (lookupError) return Response.json({error:"Lookup failed"},{status:503});
  if (!registration || registration.registration_status!=="registered") return Response.json({ok:true,ignored:true});
  const time=event.endsWith("joined") ? object.participant.join_time : object.participant.leave_time;
  const eventId=`zoom_${createHash("sha256").update([event,object.uuid||object.id,registrant,time||body.event_ts].join(":" )).digest("hex")}`;
  await recordEvent({eventName:event.endsWith("joined")?"webinar_attendance_confirmed":"webinar_participant_left",eventId,contactId:registration.contact_id,webinarRegistrationId:registrationId,metadata:{provider:"zoom",sessionId:data[0].webinar_session_id,occurredAt:time||null}});
  if (event.endsWith("joined")) {
    const {error:updateError}=await db.from("webinar_registrations").update({attendance_status:"attended",updated_at:new Date().toISOString()}).eq("id",registrationId);
    if (updateError) return Response.json({error:"Attendance update failed"},{status:503});
  }
  return Response.json({ok:true});
}
