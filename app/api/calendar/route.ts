import { getRegistrationToken } from "@/lib/auth/registration";
import { getRegistrationByToken } from "@/lib/db/repo";
import { icsFile } from "@/lib/calendar";

export async function GET() {
  const token = await getRegistrationToken();
  if (!token) return new Response("Registration required.", { status: 401 });
  const record = await getRegistrationByToken(token);
  if (!record) return new Response("Registration required.", { status: 401 });
  return new Response(icsFile(record.session), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wva-masterclass.ics"',
    },
  });
}
