import { webinarDefaults } from "@/config/app";
import { Suspense } from "react";
import { connection } from "next/server";
import { LiveClient } from "@/components/webinar/live-client";
import { getPublishedContent } from "@/lib/content/published";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: webinarDefaults.title, robots: { index: false, follow: false }, ...pageCanonical("/live") };

async function LiveContent() {
  await connection();
  const content = await getPublishedContent();
  return (
    <LiveClient
      heroTitle={content.heroTitle}
      heroAccent={content.heroAccent}
      webinarTitle={content.webinarTitle}
    />
  );
}

export default function LivePage() {
  return (
    <Suspense fallback={<main className="section wrap">Loading session details...</main>}>
      <LiveContent />
    </Suspense>
  );
}
