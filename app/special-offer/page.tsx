import { SpecialOfferClient } from "@/components/special-offer/offer-client";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "ICE Method Trading Playbook", robots: { index: false, follow: false }, ...pageCanonical("/special-offer") };

export default function SpecialOfferPage() {
  return <SpecialOfferClient />;
}
