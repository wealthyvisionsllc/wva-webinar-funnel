import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getAdminDb } from "@/lib/db/client";

export default async function OrdersPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const db = getAdminDb();
  const { data } = await db.from("orders").select("*").order("created_at", { ascending: false }).limit(100);
  return (
    <AdminShell current="/admin/orders">
      <h1>Course Orders</h1>
      <p>Payment-card data is never stored or displayed.</p>
      <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Created</th>
            <th>Status</th>
            <th>Amount</th>
            <th>Refunded</th>
            <th>Fulfillment</th>
          </tr>
        </thead>
        <tbody>
          {(data || []).map((row) => (
            <tr key={row.id}>
              <td>{row.created_at}</td>
              <td>{row.payment_status}</td>
              <td>${(Number(row.gross_amount) / 100).toFixed(2)}</td>
              <td>${(Number(row.refunded_amount) / 100).toFixed(2)}</td>
              <td>{row.fulfillment_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </AdminShell>
  );
}
