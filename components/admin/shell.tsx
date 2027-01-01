import Link from "next/link";
import type { ReactNode } from "react";

const links = [
  ["/admin", "Overview"],
  ["/admin/sessions", "Webinar Sessions"],
  ["/admin/registrations", "Registrations"],
  ["/admin/contacts", "Contacts"],
  ["/admin/applications", "Applications"],
  ["/admin/orders", "Course Orders"],
  ["/admin/analytics", "Analytics"],
  ["/admin/automations", "Automations"],
  ["/admin/content", "Content"],
  ["/admin/integrations", "Integrations"],
  ["/admin/settings", "Settings"],
];

export function AdminShell({ current, children }: { current: string; children: ReactNode }) {
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className={href === current ? "active" : ""}>
            {label}
          </Link>
        ))}
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
