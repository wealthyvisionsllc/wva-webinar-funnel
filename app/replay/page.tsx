import { Suspense } from "react";
import { connection } from "next/server";
import { ReplayClient } from "@/components/webinar/replay-client";
import { getPublishedContent } from "@/lib/content/published";

export const metadata = { title: "Day Trading for Faith-Driven Individuals Replay", robots: { index: false, follow: false } };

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
