import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

async function DynamicAdmin({ children }: { children: ReactNode }) {
  await connection();
  return children;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-root">
      <Suspense fallback={<main className="section wrap">Loading admin...</main>}>
        <DynamicAdmin>{children}</DynamicAdmin>
      </Suspense>
    </div>
  );
}
