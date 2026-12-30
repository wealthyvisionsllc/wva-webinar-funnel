import {getRegistrationToken} from "@/lib/auth/registration";
import {getRegistrationByToken} from "@/lib/db/repo";

export async function GET() {
  const token=await getRegistrationToken();
  const record=token?await getRegistrationByToken(token):null;
  const session=record?.session;
  if (!record || record.registration.registrationStatus!=="registered" || !session || !session.replayEnabled || !session.replayUrl || (session.replayExpiresAt && new Date(session.replayExpiresAt)<=new Date())) return Response.json({available:false},{headers:{"Cache-Control":"no-store"}});
  return Response.json({available:true,url:session.replayUrl,title:session.title},{headers:{"Cache-Control":"no-store"}});
}
