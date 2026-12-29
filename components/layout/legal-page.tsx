import { Footer } from "@/components/layout/footer";
import { FunnelHeader } from "@/components/layout/funnel-header";

export function LegalPage({
  title,
  sections,
}: {
  title: string;
  sections: [string, string][];
}) {
  return (
    <>
      <FunnelHeader />
      <main id="main" className="funnel-shell legal-page drop-anim">
        <section className="section">
          <div className="wrap">
            <article className="legal panel">
              <p className="eyebrow">Wealthy Visions Academy</p>
              <h1>{title}</h1>
              <p>Effective date: December 28, 2026. This page is prepared for business and legal review before production launch.</p>
              {sections.map(([heading, text]) => (
                <section key={heading}>
                  <h2>{heading}</h2>
                  <p>{text}</p>
                </section>
              ))}
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
