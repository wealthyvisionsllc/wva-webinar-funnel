import { ApplicationForm } from "@/components/apply/application-form";
import { Footer } from "@/components/layout/footer";
import { FunnelHeader } from "@/components/layout/funnel-header";
import { application } from "@/config/application";
import { pageCanonical } from "@/lib/seo";

export const metadata = {
  title: "Apply for Mentorship",
  robots: { index: false, follow: false },
  ...pageCanonical("/apply"),
};

export default function ApplyPage() {
  return (
    <>
      <FunnelHeader />
      <main id="main" className="funnel-shell apply-page">
        <section className="section">
          <div className="wrap apply-layout">
            <div className="apply-pitch">
              <p className="eyebrow">{application.eyebrow}</p>
              <h1>{application.title}</h1>
              <p className="offer-lede">{application.lede}</p>
              <ol className="apply-steps">
                {application.steps.map(([title, body]) => (
                  <li key={title}>
                    <strong>{title}</strong>
                    <p>{body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="apply-card panel">
              <ApplicationForm />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
