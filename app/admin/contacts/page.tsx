import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

const PAGE_SIZE = 25;

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page || 1));
  const from = (page - 1) * PAGE_SIZE;
  const db = getAdminDb();
  let query = db
    .from("contacts")
    .select("id, first_name, email, phone, original_utm_source, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (q) {
    const safe = q.replaceAll(",", " ").replaceAll("%", "");
    query = query.or(`first_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const { data, count } = await query;
  const pages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));

  return (
    <AdminShell current="/admin/contacts">
      <h1>Contacts</h1>
      <form className="admin-filters" method="get">
        <input name="q" defaultValue={q} placeholder="Search name or email" />
        <button className="ghost" type="submit">
          Search
        </button>
        <a className="ghost" href="/api/admin/export?type=contacts">
          Export CSV
        </a>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Source</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((row) => (
              <tr key={row.id}>
                <td>
                  <Link href={`/admin/contacts/${row.id}`}>{row.first_name}</Link>
                </td>
                <td>{row.email}</td>
                <td>{row.phone || "—"}</td>
                <td>{row.original_utm_source || "direct"}</td>
                <td>{row.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Page {page} of {pages}
        {page > 1 && (
          <>
            {" · "}
            <Link href={`/admin/contacts?q=${encodeURIComponent(q)}&page=${page - 1}`}>Previous</Link>
          </>
        )}
        {page < pages && (
          <>
            {" · "}
            <Link href={`/admin/contacts?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next</Link>
          </>
        )}
      </p>
    </AdminShell>
  );
}
