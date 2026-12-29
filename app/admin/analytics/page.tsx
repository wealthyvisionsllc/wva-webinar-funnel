import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

export default async function AnalyticsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const db = getAdminDb();
  const { data } = await db.from("funnel_events").select("event_name, created_at").order("created_at", { ascending: false }).limit(200);
  const counts = new Map<string, number>();
  for (const event of data || []) {
    counts.set(event.event_name, (counts.get(event.event_name) || 0) + 1);
  }
  return (
    <AdminShell current="/admin/analytics">
      <h1>Analytics</h1>
      <p>Metrics below are based on stored funnel events. Advertising spend is not assumed.</p>
      <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Count</th>
          </tr>
        </thead>
        <tbody>
          {[...counts.entries()].map(([name, count]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </AdminShell>
  );
}
