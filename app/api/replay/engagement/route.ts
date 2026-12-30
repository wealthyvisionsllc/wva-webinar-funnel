import {getRegistrationToken} from "@/lib/auth/registration";
import {getRegistrationByToken,recordEvent} from "@/lib/db/repo";
export async function POST(request:Request) {
  const origin=request.headers.get("origin");
  if(origin && new URL(origin).host!==new URL(request.url).host) return Response.json({error:"Invalid origin"},{status:403});
  const token=await getRegistrationToken();
  const record=token?await getRegistrationByToken(token):null;
  if(!record || record.registration.registrationStatus!=="registered" || !record.session.replayEnabled || !record.session.replayUrl || (record.session.replayExpiresAt && new Date(record.session.replayExpiresAt)<=new Date())) return Response.json({error:"Replay unavailable"},{status:403});
  await recordEvent({eventName:"replay_play_started",eventId:`replay_play_${record.registration.id}`,contactId:record.contact.id,webinarRegistrationId:record.registration.id,metadata:{sessionId:record.session.id,source:"browser_play"}});
  return Response.json({ok:true});
}
