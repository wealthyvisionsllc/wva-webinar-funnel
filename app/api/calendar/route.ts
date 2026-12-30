import { getCurrentRegistration } from "@/lib/auth/registration";
import { icsFile } from "@/lib/calendar";

export async function GET() {
  const record = await getCurrentRegistration();
  if (!record) return new Response("Registration required.", { status: 401 });
  return new Response(icsFile(record.session), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wva-masterclass.ics"',
    },
  });
}
