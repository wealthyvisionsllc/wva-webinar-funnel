import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

export async function GET() {
  if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const db = getAdminDb();
  // Registration counts come from Supabase seats, never from ActiveCampaign list size.
  const [{ count: contacts }, { count: registrations }, { count: attended }, { count: purchased }] = await Promise.all([
    db.from("contacts").select("*", { count: "exact", head: true }),
    db.from("webinar_registrations").select("*", { count: "exact", head: true }),
    db.from("webinar_registrations").select("*", { count: "exact", head: true }).eq("attendance_status", "attended"),
    db.from("orders").select("*", { count: "exact", head: true }).in("payment_status", ["paid", "partially_refunded"]),
  ]);
  return Response.json({
    contacts: contacts || 0,
    registrations: registrations || 0,
    attended: attended || 0,
    courseSales: purchased || 0,
    attendanceRate: registrations ? Number(((attended || 0) / registrations).toFixed(4)) : null,
  });
}
