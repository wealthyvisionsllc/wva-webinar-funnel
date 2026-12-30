import { redirect } from "next/navigation";
import { allowLiveEmail, allowLivePayments } from "@/lib/env";
import { AdminShell } from "@/components/admin/shell";
import { offer, webinarDefaults } from "@/config/app";
import { isAdminAuthenticated } from "@/lib/auth/admin";

export default async function SettingsPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  return (
    <AdminShell current="/admin/settings">
      <h1>Settings</h1>
      <article className="panel card">
        <p>Webinar: {webinarDefaults.title}</p>
        <p>Schedule: Sunday {webinarDefaults.hour}:00 {webinarDefaults.timezone}</p>
        <p>Duration: {webinarDefaults.durationMinutes} minutes</p>
        <p>Course price: ${(offer.priceMinor / 100).toFixed(2)}</p>
        <p>Live payments: {allowLivePayments() ? "enabled" : "disabled"}</p>
        <p>Live email: {allowLiveEmail() ? "enabled" : "disabled"}</p>
      </article>
    </AdminShell>
  );
}
