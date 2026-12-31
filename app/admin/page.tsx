import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";
import { listSessions } from "@/lib/db/repo";

function dayKey(value: string) {
  return value.slice(0, 10);
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; session?: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const params = await searchParams;
  const db = getAdminDb();
  const sessions = await listSessions();
  const from = params.from || "";
  const to = params.to || "";

  let registrationQuery = db.from("webinar_registrations").select("id, registered_at, utm_source, webinar_session_id, attendance_status, special_offer_status");
  if (from) registrationQuery = registrationQuery.gte("registered_at", `${from}T00:00:00.000Z`);
  if (to) registrationQuery = registrationQuery.lte("registered_at", `${to}T23:59:59.999Z`);
  if (params.session) registrationQuery = registrationQuery.eq("webinar_session_id", params.session);

  const [{ data: registrations }, { count: contacts }, { data: orders }, { data: events }] = await Promise.all([
    registrationQuery,
    db.from("contacts").select("*", { count: "exact", head: true }),
    db.from("orders").select("gross_amount, refunded_amount, payment_status, created_at"),
    db.from("funnel_events").select("event_name, created_at"),
  ]);

  const rows = registrations || [];
  const charged = (orders || []).filter((order) =>
    ["paid", "partially_refunded", "refunded"].includes(order.payment_status),
  );
  const paid = charged.filter((order) => order.payment_status !== "refunded");
  const gross = charged.reduce((sum, order) => sum + Number(order.gross_amount || 0), 0);
  const refunds = charged.reduce((sum, order) => sum + Number(order.refunded_amount || 0), 0);
  const offerViews = (events || []).filter((event) => event.event_name === "special_offer_viewed").length;
  const attended = rows.filter((row) => row.attendance_status === "attended").length;
  const conversion = rows.length ? ((paid.length / rows.length) * 100).toFixed(1) : "0.0";
  const revenuePerRegistrant = rows.length ? ((gross - refunds) / rows.length / 100).toFixed(2) : "0.00";

  const daily = new Map<string, number>();
  for (const row of rows) {
    const key = dayKey(row.registered_at);
    daily.set(key, (daily.get(key) || 0) + 1);
  }
  const dailyEntries = [...daily.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-14);
  const maxDaily = Math.max(1, ...dailyEntries.map(([, count]) => count));

  const bySource = new Map<string, number>();
  for (const row of rows) {
    const key = row.utm_source || "direct";
    bySource.set(key, (bySource.get(key) || 0) + 1);
  }

  return (
    <AdminShell current="/admin">
      <h1>Overview</h1>
      <form className="admin-filters" method="get">
        <input type="date" name="from" defaultValue={from} />
        <input type="date" name="to" defaultValue={to} />
        <select name="session" defaultValue={params.session || ""}>
          <option value="">All sessions</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.scheduledStartAt}
            </option>
          ))}
        </select>
        <button className="ghost" type="submit">
          Apply filters
        </button>
      </form>
      <div className="metrics">
        <article className="panel metric">
          <p>Registrations</p>
          <h2>{rows.length}</h2>
        </article>
        <article className="panel metric">
          <p>Contacts</p>
          <h2>{contacts || 0}</h2>
        </article>
        <article className="panel metric">
          <p>Verified purchases</p>
          <h2>{paid.length}</h2>
        </article>
        <article className="panel metric">
          <p>Refund-adjusted revenue</p>
          <h2>${((gross - refunds) / 100).toFixed(2)}</h2>
        </article>
        <article className="panel metric">
          <p>Special offer views</p>
          <h2>{offerViews}</h2>
        </article>
        <article className="panel metric">
          <p>Offer conversion</p>
          <h2>{conversion}%</h2>
        </article>
        <article className="panel metric">
          <p>Revenue per registrant</p>
          <h2>${revenuePerRegistrant}</h2>
        </article>
        <article className="panel metric">
          <p>Verified attendance</p>
          <h2>{attended}</h2>
        </article>
      </div>
      <p className="muted">Registration counts come from Supabase seats, not ActiveCampaign list size. Revenue per registrant = refund-adjusted course revenue / webinar registrations. Advertising spend is not assumed.</p>
      <h2>Daily registration volume</h2>
      <div className="chart-bars">
        {dailyEntries.length ? (
          dailyEntries.map(([day, count]) => (
            <div key={day}>
              <span>{day}</span>
              <div className="chart-bar" style={{ width: `${(count / maxDaily) * 100}%` }} />
              <strong>{count}</strong>
            </div>
          ))
        ) : (
          <p>No registrations in this range.</p>
        )}
      </div>
      <h2>Registrations by source</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Registrations</th>
            </tr>
          </thead>
          <tbody>
            {[...bySource.entries()].map(([source, count]) => (
              <tr key={source}>
                <td>{source}</td>
                <td>{count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Upcoming sessions</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Start</th>
              <th>Status</th>
              <th>Slug</th>
            </tr>
          </thead>
          <tbody>
            {sessions.slice(0, 8).map((session) => (
              <tr key={session.id}>
                <td>{session.scheduledStartAt}</td>
                <td>{session.status}</td>
                <td>{session.slug}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
