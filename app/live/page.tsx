import { LiveClient } from "@/components/webinar/live-client";

export const metadata = { title: "Live Masterclass", robots: { index: false, follow: false } };

export default function LivePage() {
  return <LiveClient />;
}
