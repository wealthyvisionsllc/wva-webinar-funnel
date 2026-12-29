import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { isAdminAuthenticated } from "@/lib/auth/admin";

function status(configured: boolean) {
  return configured ? "Configured" : "Not configured";
}

export default async function IntegrationsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const rows = [
    ["Supabase", Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)],
    ["Live payments", process.env.ALLOW_LIVE_PAYMENTS === "true"],
    ["Whop checkout", Boolean(process.env.WHOP_CHECKOUT_URL)],
    ["Whop API", Boolean(process.env.WHOP_API_KEY)],
    ["Whop webhook", Boolean(process.env.WHOP_WEBHOOK_SECRET)],
    ["Playbook access URL", Boolean(process.env.COURSE_ACCESS_URL)],
    ["Close CRM", Boolean(process.env.CLOSE_API_KEY)],
    ["ActiveCampaign", Boolean(process.env.ACTIVECAMPAIGN_API_KEY)],
    ["Webinar provider", Boolean(process.env.WEBINAR_PROVIDER)],
    ["Meta Pixel", Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID)],
    ["GA4", Boolean(process.env.NEXT_PUBLIC_GA_ID)],
  ] as const;
  return (
    <AdminShell current="/admin/integrations">
      <h1>Integrations</h1>
      <p>Secret keys are never displayed.</p>
      <table className="table">
        <tbody>
          {rows.map(([name, configured]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{status(configured)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  );
}
