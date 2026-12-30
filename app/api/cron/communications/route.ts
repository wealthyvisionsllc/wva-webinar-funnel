import {cronSecret,allowLiveEmail} from "@/lib/env";
import {getAdminDb} from "@/lib/db/client";
import {syncWebinarBehavior} from "@/lib/integrations/email";

// Provider queue handoff only. A real scheduler (one-minute cadence) must call this
// with the cron secret; Vercel's existing daily session cron is not enough.
export async function GET(request:Request) {
  if (!cronSecret() || request.headers.get("authorization")!==`Bearer ${cronSecret()}`) return Response.json({error:"Unauthorized"},{status:401});
  if (!allowLiveEmail()) return Response.json({ok:true,disabled:true});
  const db=getAdminDb();
  const now=new Date();
  const {data:rows,error}=await db.from("scheduled_communications").select("id,contact_id,webinar_registration_id,message_type,scheduled_at,attempt_count").eq("channel","email").in("status",["pending","failed"]).neq("message_type","confirmation").lte("scheduled_at",now.toISOString()).lt("attempt_count",3).order("scheduled_at",{ascending:true}).limit(10);
  if (error) return Response.json({error:"Queue lookup failed"},{status:503});
  let handedOff=0,skipped=0,failed=0;
  for (const row of rows) {
    const {data:claim,error:claimError}=await db.from("scheduled_communications").update({status:"queued",attempt_count:row.attempt_count+1,updated_at:now.toISOString()}).eq("id",row.id).in("status",["pending","failed"]).eq("attempt_count",row.attempt_count).select("id").maybeSingle();
    if (claimError || !claim) continue;
    // A stale/missed reminder must not be sent late, particularly after a session.
    const postWebinar=["no_show","left_before_offer","offer_reached"].includes(row.message_type);
    const stale=+now-new Date(row.scheduled_at).getTime()>(postWebinar?24*60:10)*60000;
    const [{data:reg,error:regError},{data:contact,error:contactError}]=await Promise.all([db.from("webinar_registrations").select("webinar_session_id,registration_status,confirmation_email_status,application_status").eq("id",row.webinar_registration_id).maybeSingle(),db.from("contacts").select("normalized_email,email_marketing_consent").eq("id",row.contact_id).maybeSingle()]);
    let result:{ok:boolean;skipped?:boolean;error?:string};
    if (regError || contactError) result={ok:false,error:"Registration lookup failed"};
    else if (stale || !reg || !contact || reg.registration_status!=="registered" || !contact.email_marketing_consent || reg.confirmation_email_status!=="queued" || (postWebinar && Boolean(reg.application_status))) result={ok:true,skipped:true};
    else {
      const {data:session,error:sessionError}=await db.from("webinar_sessions").select("status,scheduled_start_at,duration_minutes").eq("id",reg.webinar_session_id).maybeSingle();
      if(sessionError) result={ok:false,error:"Session lookup failed"};
      else if(!session || session.status==="canceled"||(!postWebinar&&(session.status==="completed"||+now>new Date(session.scheduled_start_at).getTime()+session.duration_minutes*60000))) result={ok:true,skipped:true};
      else result=await syncWebinarBehavior({email:contact.normalized_email,sessionId:reg.webinar_session_id,messageType:row.message_type});
    }
    const status=result.ok?(result.skipped?"skipped":"queued"):"failed";
    if(status==="queued") handedOff++; else if(status==="skipped") skipped++; else failed++;
    const {error:writeError}=await db.from("scheduled_communications").update({status,failure_reason:result.error||null,updated_at:new Date().toISOString()}).eq("id",row.id);
    if(writeError) return Response.json({error:"Queue status write failed",handedOff,skipped,failed},{status:503});
  }
  return Response.json({ok:true,handedOff,skipped,failed});
}
