import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const { id } = await params;
  const db = getAdminDb();
  const { data: contact } = await db.from("contacts").select("*").eq("id", id).maybeSingle();
  if (!contact) notFound();
  const { data: registrations } = await db
    .from("webinar_registrations")
    .select("id, registered_at, special_offer_status, attendance_status, application_status, webinar_sessions(scheduled_start_at, status)")
    .eq("contact_id", id)
    .order("registered_at", { ascending: false });

  return (
    <AdminShell current="/admin/contacts">
      <h1>{contact.first_name}</h1>
      <article className="panel card">
        <p>{contact.email}</p>
        <p>{contact.phone || "No phone provided"}</p>
        <p>Original source: {contact.original_utm_source || "direct"}</p>
        <p>Email consent: {contact.email_marketing_consent ? "yes" : "no"}</p>
        <p>SMS consent: {contact.sms_marketing_consent ? "yes" : "no"}</p>
      </article>
      <h2>Session history</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Registered</th>
              <th>Session</th>
              <th>Offer</th>
              <th>Attendance</th>
              <th>Application</th>
            </tr>
          </thead>
          <tbody>
            {(registrations || []).map((row) => {
              const session = row.webinar_sessions as { scheduled_start_at?: string; status?: string } | null;
              return (
                <tr key={row.id}>
                  <td>{row.registered_at}</td>
                  <td>
                    {session?.scheduled_start_at} ({session?.status})
                  </td>
                  <td>{row.special_offer_status}</td>
                  <td>{row.attendance_status}</td>
                  <td>{row.application_status || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
