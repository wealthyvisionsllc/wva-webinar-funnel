import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

export default async function AutomationsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const db = getAdminDb();
  const { data } = await db.from("scheduled_communications").select("*").order("scheduled_at", { ascending: true }).limit(100);
  return (
    <AdminShell current="/admin/automations">
      <h1>Automations</h1>
      <p>Reminders are scheduled relative to each registrant&apos;s session. Live sending stays disabled until email/SMS providers are configured.</p>
      <table className="table">
        <thead>
          <tr>
            <th>When</th>
            <th>Channel</th>
            <th>Type</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {(data || []).map((row) => (
            <tr key={row.id}>
              <td>{row.scheduled_at}</td>
              <td>{row.channel}</td>
              <td>{row.message_type}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  );
}
