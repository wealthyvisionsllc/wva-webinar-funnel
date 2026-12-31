import { ThankYouClient } from "@/components/webinar/thank-you-client";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "You're Registered", robots: { index: false, follow: false }, ...pageCanonical("/thank-you") };

export default function ThankYouPage() {
  return <ThankYouClient />;
}
