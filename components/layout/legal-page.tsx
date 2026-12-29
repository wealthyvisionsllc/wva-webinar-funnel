import { Footer } from "@/components/layout/footer";
import { MarketBackdrop } from "@/components/layout/market-backdrop";

export function LegalPage({
  title,
  sections,
}: {
  title: string;
  sections: [string, string][];
}) {
  return (
    <>
      <main id="main" className="section funnel-page drop-anim" style={{ position: "relative", overflow: "hidden" }}>
        <MarketBackdrop />
        <div className="wrap legal">
          <p className="eyebrow">Wealthy Visions Academy</p>
          <h1>{title}</h1>
          <p>Effective date: December 28, 2026. This page is prepared for business and legal review before production launch.</p>
          {sections.map(([heading, text]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
