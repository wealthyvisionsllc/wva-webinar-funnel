import { Suspense } from "react";
import { connection } from "next/server";
import { RegisterClient } from "@/components/registration/register-client";
import { SessionProvider } from "@/components/webinar/session-context";
import { getPublicUpcoming } from "@/lib/db/repo";

export const metadata = { title: "Reserve Your Free Seat", robots: { index: false, follow: false } };

async function RegisterContent() {
  await connection();
  const session = await getPublicUpcoming();
  return (
    <SessionProvider initial={session}>
      <RegisterClient />
    </SessionProvider>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<main className="section wrap">Loading registration...</main>}>
      <RegisterContent />
    </Suspense>
  );
}
