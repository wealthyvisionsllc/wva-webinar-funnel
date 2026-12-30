import { classifyAttendance } from "@/lib/webinar/behavior";
import {z} from "zod";
import {isAdminAuthenticated} from "@/lib/auth/admin";
import {getAdminDb} from "@/lib/db/client";
import {getSession,recordEvent} from "@/lib/db/repo";
const inputSchema=z.object({sessionId:z.string().uuid(),reportComplete:z.literal(true),confirm:z.literal(true),offerAt:z.string().datetime().optional(),participants:z.array(z.object({registrantId:z.string().min(1).max(200),joinedAt:z.string().datetime(),leftAt:z.string().datetime()})).max(10000)});

// Import only a complete, verified Zoom attendance report after the session; do not infer
// no-shows from missing or delayed webhooks. This queues follow-up, never sends it directly.
export async function POST(request:Request){
  if(!(await isAdminAuthenticated())) return Response.json({error:"Unauthorized"},{status:401});
  const origin=request.headers.get("origin");
  if(origin&&new URL(origin).host!==new URL(request.url).host) return Response.json({error:"Invalid origin"},{status:403});
  const parsed=inputSchema.safeParse(await request.json());
  if(!parsed.success) return Response.json({error:"Verified complete report and confirmation required"},{status:400});
  const input=parsed.data;
  const session=await getSession(input.sessionId);
  if(!session||session.provider!=="zoom"||session.status==="canceled"||Date.now()<Date.parse(session.scheduledStartAt)+session.durationMinutes*60000) return Response.json({error:"A completed Zoom session is required"},{status:409});
  const offerAt=input.offerAt?Date.parse(input.offerAt):null;
  if(offerAt!==null&&(offerAt<Date.parse(session.scheduledStartAt)||offerAt>Date.parse(session.scheduledStartAt)+session.durationMinutes*60000)) return Response.json({error:"Offer time outside scheduled webinar"},{status:400});
  const db=getAdminDb();
  const {data:mappings,error}=await db.from("webinar_provider_registrations").select("registration_id,registrant_id").eq("webinar_session_id",session.id).limit(10000);
  if(error) return Response.json({error:"Provider mappings unavailable"},{status:503});
  // Reject inconsistent interval data and duplicate report imports with conflicting outcomes.
  if(input.participants.some(p=>Date.parse(p.leftAt)<Date.parse(p.joinedAt))) return Response.json({error:"Invalid attendance interval"},{status:400});
  const batches=new Map<string,typeof input.participants>();
  for(const participant of input.participants){const batch=batches.get(participant.registrantId)||[];batch.push(participant);batches.set(participant.registrantId,batch);}
  let attended=0,noShow=0,queued=0,unclassified=0;
  for(const mapping of mappings){
    const {data:reg,error:regError}=await db.from("webinar_registrations").select("id,contact_id,registration_status,attendance_status,application_status").eq("id",mapping.registration_id).maybeSingle();
    if(regError) return Response.json({error:"Registration lookup failed"},{status:503});
    if(!reg||reg.registration_status!=="registered") continue;
    const intervals=batches.get(mapping.registrant_id)||[];
    const didAttend=intervals.length>0;
    if(!didAttend&&reg.attendance_status==="attended"){unclassified++;continue;}
    const status=didAttend?"attended":"no_show";
    const {error:updateError}=await db.from("webinar_registrations").update({attendance_status:status,updated_at:new Date().toISOString()}).eq("id",reg.id);
    if(updateError) return Response.json({error:"Attendance update failed"},{status:503});
    if(didAttend) attended++; else noShow++;
    const behavior=classifyAttendance(intervals,offerAt);
    await recordEvent({eventName:"webinar_attendance_report_reconciled",eventId:`report_${reg.id}`,contactId:reg.contact_id,webinarRegistrationId:reg.id,metadata:{sessionId:session.id,status,behavior}});
    if(!behavior||reg.application_status){unclassified++;continue;}
    const {data:contact,error:contactError}=await db.from("contacts").select("email_marketing_consent").eq("id",reg.contact_id).maybeSingle();
    if(contactError) return Response.json({error:"Consent lookup failed"},{status:503});
    if(!contact?.email_marketing_consent) continue;
    const {error:queueError}=await db.from("scheduled_communications").upsert({contact_id:reg.contact_id,webinar_registration_id:reg.id,channel:"email",message_type:behavior,scheduled_at:new Date().toISOString(),status:"pending"},{onConflict:"webinar_registration_id,channel,message_type",ignoreDuplicates:true});
    if(queueError) return Response.json({error:"Follow-up queue failed"},{status:503});
    queued++;
  }
  return Response.json({ok:true,attended,noShow,queued,unclassified,mapped:mappings.length});
}
