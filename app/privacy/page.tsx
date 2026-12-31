import { LegalPage } from "@/components/layout/legal-page";
import { company } from "@/config/app";
import { pageCanonical } from "@/lib/seo";

export const metadata = { title: "Privacy Policy", ...pageCanonical("/privacy") };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      sections={[
        ["Who we are", `This Privacy Policy applies to ${company.name}, operated by ${company.legalName}. Contact: ${company.legalName}, ${company.address}. Email: ${company.email}.`],
        ["What we collect", "We collect your first name, email address, phone number, consent choices, and campaign parameters when you register for the masterclass. We do not collect religious affiliation, age, income, or trading history on the webinar registration form. If you apply for mentorship, we also collect your last name, your trading experience, challenges and goals, the time you can give to trading, your monthly income range, and whether and when you are ready to invest in the program."],
        ["Why we collect it", "We use this information to reserve your seat, send event details, operate the optional playbook offer, review mentorship applications and contact you about them, and maintain our records. Registering requires you to agree to receive emails from us, and you can unsubscribe at any time. SMS messages are optional, require a separate opt-in, and are never preselected."],
        ["Service providers", "We use Supabase for application data, and may use Close, ActiveCampaign, Whop, Calendly, and webinar providers when those integrations are configured. Hosting and analytics providers may process technical details such as IP address and device information."],
        ["Retention and choices", `We keep registration records for 2 years unless a longer period is required. You may request access, correction, deletion, or withdrawal of consent by contacting ${company.email}.`],
      ]}
    />
  );
}
