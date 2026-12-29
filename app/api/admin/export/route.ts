import { isAdminAuthenticated } from "@/lib/auth/admin";
import { toCsv } from "@/lib/admin/csv";
import { getAdminDb } from "@/lib/db/client";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get("type") || "registrations";
  const db = getAdminDb();

  if (type === "contacts") {
    const { data } = await db
      .from("contacts")
      .select("id, first_name, email, phone, original_utm_source, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    return new Response(toCsv(data || []), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=wva-contacts.csv",
      },
    });
  }

  const { data } = await db
    .from("webinar_registrations")
    .select(
      "id, registered_at, special_offer_status, attendance_status, utm_source, utm_campaign, contacts(first_name, email), webinar_sessions(scheduled_start_at)",
    )
    .order("registered_at", { ascending: false })
    .limit(5000);

  const rows = (data || []).map((row) => {
    const contact = row.contacts as { first_name?: string; email?: string } | null;
    const session = row.webinar_sessions as { scheduled_start_at?: string } | null;
    return {
      registered_at: row.registered_at,
      first_name: contact?.first_name,
      email: contact?.email,
      session: session?.scheduled_start_at,
      special_offer_status: row.special_offer_status,
      attendance_status: row.attendance_status,
      utm_source: row.utm_source,
      utm_campaign: row.utm_campaign,
    };
  });

  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=wva-registrations.csv",
    },
  });
}
