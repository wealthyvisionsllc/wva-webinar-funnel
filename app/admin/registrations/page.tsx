import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";
import { listSessions } from "@/lib/db/repo";

const PAGE_SIZE = 25;

export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    session?: string;
    source?: string;
    offer?: string;
    attendance?: string;
    page?: string;
  }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1));
  const from = (page - 1) * PAGE_SIZE;
  const db = getAdminDb();
  const sessions = await listSessions();
  let query = db
    .from("webinar_registrations")
    .select(
      "id, registered_at, special_offer_status, attendance_status, application_status, utm_source, utm_campaign, contacts(first_name, email), webinar_sessions(scheduled_start_at)",
      { count: "exact" },
    )
    .order("registered_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (params.session) query = query.eq("webinar_session_id", params.session);
  if (params.source) query = query.eq("utm_source", params.source);
  if (params.offer) query = query.eq("special_offer_status", params.offer);
  if (params.attendance) query = query.eq("attendance_status", params.attendance);

  const { data, count } = await query;
  const q = params.q?.trim().toLowerCase() || "";
  const rows = (data || []).filter((row) => {
    if (!q) return true;
    const contact = row.contacts as { first_name?: string; email?: string } | null;
    return `${contact?.first_name || ""} ${contact?.email || ""}`.toLowerCase().includes(q);
  });
  const pages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));

  return (
    <AdminShell current="/admin/registrations">
      <h1>Registrations</h1>
      <form className="admin-filters" method="get">
        <input name="q" defaultValue={params.q || ""} placeholder="Search name or email" />
        <select name="session" defaultValue={params.session || ""}>
          <option value="">All sessions</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.scheduledStartAt}
            </option>
          ))}
        </select>
        <input name="source" defaultValue={params.source || ""} placeholder="Source" />
        <select name="offer" defaultValue={params.offer || ""}>
          <option value="">All offer statuses</option>
          <option value="unseen">Unseen</option>
          <option value="viewed">Viewed</option>
          <option value="declined">Declined</option>
          <option value="checkout_started">Checkout started</option>
          <option value="purchased">Purchased</option>
        </select>
        <select name="attendance" defaultValue={params.attendance || ""}>
          <option value="">All attendance</option>
          <option value="unknown">Unknown</option>
          <option value="attended">Attended</option>
          <option value="no_show">No show</option>
        </select>
        <button className="ghost" type="submit">
          Filter
        </button>
        <a className="ghost" href="/api/admin/export?type=registrations">
          Export CSV
        </a>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Registered</th>
              <th>Name</th>
              <th>Email</th>
              <th>Session</th>
              <th>Offer</th>
              <th>Attendance</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const contact = row.contacts as { first_name?: string; email?: string } | null;
              const session = row.webinar_sessions as { scheduled_start_at?: string } | null;
              return (
                <tr key={row.id}>
                  <td>{row.registered_at}</td>
                  <td>{contact?.first_name}</td>
                  <td>{contact?.email}</td>
                  <td>{session?.scheduled_start_at}</td>
                  <td>{row.special_offer_status}</td>
                  <td>{row.attendance_status}</td>
                  <td>{row.utm_source || "direct"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Page {page} of {pages}
        {page > 1 && (
          <>
            {" · "}
            <Link href={`/admin/registrations?page=${page - 1}`}>Previous</Link>
          </>
        )}
        {page < pages && (
          <>
            {" · "}
            <Link href={`/admin/registrations?page=${page + 1}`}>Next</Link>
          </>
        )}
      </p>
    </AdminShell>
  );
}
