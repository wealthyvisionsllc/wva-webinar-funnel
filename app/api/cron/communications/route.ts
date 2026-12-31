import { cronSecret } from "@/lib/env";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!cronSecret() || auth !== `Bearer ${cronSecret()}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json({
    ok: true,
    sender: "activecampaign",
    processed: 0,
    note: "App email sending is disabled. ActiveCampaign owns confirmation and reminders.",
  });
}
