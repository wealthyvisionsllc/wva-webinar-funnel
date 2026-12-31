import { Suspense } from "react";
import { connection } from "next/server";
import { RegisterClient } from "@/components/registration/register-client";
import { SessionProvider } from "@/components/webinar/session-context";
import { getPublishedContent } from "@/lib/content/published";
import { getPublicUpcoming } from "@/lib/db/repo";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "Reserve Your Free Seat", robots: { index: false, follow: false }, ...pageCanonical("/register") };

async function RegisterContent() {
  await connection();
  const [session, content] = await Promise.all([getPublicUpcoming(), getPublishedContent()]);
  return (
    <SessionProvider initial={session}>
      <RegisterClient heroTitle={content.heroTitle} heroAccent={content.heroAccent} heroBody={content.heroBody} />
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
