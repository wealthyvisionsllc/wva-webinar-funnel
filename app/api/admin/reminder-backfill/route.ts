import { isAdminAuthenticated } from "@/lib/auth/admin";
import { listMissingReminderTags } from "@/lib/registration/reminder-backfill";

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const result = await listMissingReminderTags();
  return Response.json({
    readOnly: true,
    note: "This lists missing reminder tags. It does not add tags or resubscribe anyone.",
    ...result,
  });
}
