import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { SessionManager } from "@/components/admin/session-manager";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { listSessions } from "@/lib/db/repo";

export default async function SessionsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const sessions = await listSessions();
  return (
    <AdminShell current="/admin/sessions">
      <h1>Webinar Sessions</h1>
      <p>Canceling or rescheduling a session preserves historical records. Confirm those actions before saving. Reminder times follow the contact&apos;s registered session.</p>
      <SessionManager sessions={sessions} />
    </AdminShell>
  );
}
