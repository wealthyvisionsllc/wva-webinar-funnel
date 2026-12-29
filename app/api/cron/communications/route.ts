import { cronSecret } from "@/lib/env";
import { dispatchDueCommunications } from "@/lib/email/dispatch";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const url = new URL(request.url);
  const bearer = auth === `Bearer ${cronSecret()}`;
  const query = url.searchParams.get("secret") === cronSecret();
  if (!cronSecret() || (!bearer && !query)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const communications = await dispatchDueCommunications(100);
  return Response.json({ ok: true, processed: communications.length, communications });
}
