import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { applicationAnswers, type Application } from "@/lib/application/schema";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";
import { formatEasternDateTime } from "@/lib/webinar/timezone";

const LIMIT = 100;

export default async function ApplicationsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const { data, error } = await getAdminDb()
    .from("funnel_events")
    .select("id, contact_id, metadata, created_at")
    .eq("event_name", "application_completed")
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw error;
  const rows = data || [];

  return (
    <AdminShell current="/admin/applications">
      <h1>Applications</h1>
      <p className="muted">{rows.length === LIMIT ? `The newest ${LIMIT} applications.` : "Newest first."}</p>
      {rows.length ? null : <p>No applications yet.</p>}
      {rows.map((row) => {
        const item = (row.metadata || {}) as Partial<Application> & { crm?: string; qualified?: boolean };
        return (
          <article className="panel card" key={row.id}>
            <h2>
              <Link href={`/admin/contacts/${row.contact_id}`}>
                {item.firstName} {item.lastName}
              </Link>
            </h2>
            <p>
              <strong>{item.qualified ? "Qualified: sent to book a call" : "Not qualified: sent to the downsell"}</strong>
            </p>
            <p>
              {item.email} · {item.phone} · {formatEasternDateTime(row.created_at)}
            </p>
            {applicationAnswers(item).map(([label, value]) => (
              <p key={label}>
                <strong>{label}</strong> {value}
              </p>
            ))}
            <p className="muted">
              Close: {item.crm || "unknown"} · Source: {item.attribution?.utmSource || "direct"}{" "}
              {item.attribution?.utmCampaign || ""}
            </p>
          </article>
        );
      })}
    </AdminShell>
  );
}
