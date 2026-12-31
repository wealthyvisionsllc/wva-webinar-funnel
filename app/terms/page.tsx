import { LegalPage } from "@/components/layout/legal-page";
import { company } from "@/config/app";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "Terms and Conditions", ...pageCanonical("/terms") };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      sections={[
        ["Agreement", `These terms apply to ${company.name}, operated by ${company.legalName}. By using this site or registering for the masterclass, you agree to these terms.`],
        ["Educational use", "WVA provides educational material on Futures and Forex trading. Information is general and does not provide investment, tax, or legal advice."],
        ["Masterclass registration", "The live masterclass is free to register and attend. Purchasing the optional ICE Method Trading Playbook is never required to attend."],
        ["Optional playbook", "The ICE Method Trading Playbook is a separate one-time $27 offer. Read the applicable checkout terms before paying."],
        ["Responsibility", `You are responsible for your decisions. These terms are governed by the laws of the State of North Carolina. Contact ${company.email}.`],
      ]}
    />
  );
}
