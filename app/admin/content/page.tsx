import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/shell";
import { ContentForm } from "@/components/admin/content-form";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getPublishedContent } from "@/lib/content/published";

export default async function ContentPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  const content = await getPublishedContent();
  return (
    <AdminShell current="/admin/content">
      <h1>Content</h1>
      <p>Saved values override the configuration defaults. Review copy before publishing production changes.</p>
      <ContentForm initial={content} />
    </AdminShell>
  );
}
