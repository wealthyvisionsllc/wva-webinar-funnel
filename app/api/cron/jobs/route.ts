import { cronSecret } from "@/lib/env";
import { runWebinarJobs } from "@/lib/jobs/run";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!cronSecret() || auth !== `Bearer ${cronSecret()}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runWebinarJobs();
  return Response.json(result);
}
