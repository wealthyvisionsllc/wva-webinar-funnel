import { LegalPage } from "@/components/layout/legal-page";
import { landing } from "@/config/content";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "Trading Risk Disclosure", ...pageCanonical("/risk") };

export default function RiskPage() {
  return (
    <LegalPage
      title="Trading Risk Disclosure"
      sections={[
        ["Substantial risk of loss", landing.footerRisk],
        ["No guarantee", "No strategy, educator, course, or mentorship can guarantee profits, funding, or evaluation results."],
        ["Illustrative examples", "Charts and educational demonstrations on this site are illustrative. Past performance does not guarantee future results."],
        ["Independent decisions", "WVA does not manage accounts or place orders for you. Only risk capital you can afford to lose."],
      ]}
    />
  );
}
