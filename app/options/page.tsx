import { Footer } from "@/components/layout/footer";
import { FunnelHeader } from "@/components/layout/funnel-header";
import { downsell } from "@/config/application";
import { pageCanonical } from "@/lib/seo";

export const metadata = {
  title: "Your Next Step",
  robots: { index: false, follow: false },
  ...pageCanonical("/options"),
};

export default function OptionsPage() {
  return (
    <>
      <FunnelHeader />
      <main id="main" className="funnel-shell">
        <section className="section">
          <div className="wrap">
            <p className="eyebrow">{downsell.eyebrow}</p>
            <h1>{downsell.title}</h1>
            <p className="offer-lede">{downsell.lede}</p>
            <div className="options-grid">
              {downsell.products
                .filter((product) => product.url)
                .map((product) => (
                  <article className="option-card panel" key={product.name}>
                    <h2>{product.name}</h2>
                    <p className="option-price">{product.price}</p>
                    <p>{product.body}</p>
                    <a className="cta" href={product.url}>
                      {product.cta}
                    </a>
                  </article>
                ))}
            </div>
            <p className="muted">
              {downsell.note} <a href="/risk">Read the full risk disclosure</a>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
