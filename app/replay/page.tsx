import { webinarDefaults } from "@/config/app";
import { Suspense } from "react";
import { connection } from "next/server";
import { ReplayClient } from "@/components/webinar/replay-client";
import { getPublishedContent } from "@/lib/content/published";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: `${webinarDefaults.title} Replay`, robots: { index: false, follow: false }, ...pageCanonical("/replay") };

async function ReplayContent() {
  await connection();
  const content = await getPublishedContent();
  return (
    <ReplayClient
      heroTitle={content.heroTitle}
      heroAccent={content.heroAccent}
      webinarTitle={content.webinarTitle}
    />
  );
}

export default function ReplayPage() {
  return (
    <Suspense fallback={<main className="section wrap">Checking replay availability...</main>}>
      <ReplayContent />
    </Suspense>
  );
}
