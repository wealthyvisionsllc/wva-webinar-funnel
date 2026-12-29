"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { brand } from "@/config/app";
import { specialOffer } from "@/config/content";
import { Footer } from "@/components/layout/footer";
import { FunnelHeader, FunnelLoading } from "@/components/layout/funnel-header";

type SessionPayload = {
  authenticated: boolean;
  firstName?: string;
  purchased?: boolean;
  curriculum?: string[];
  coursePriceMinor?: number;
  specialOfferVideoUrl?: string;
};

export function SpecialOfferClient() {
  const router = useRouter();
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/session")
      .then(async (response) => {
        if (!response.ok) {
          router.push("/");
          return;
        }
        setSession(await response.json());
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "special_offer_viewed" }),
        });
      })
      .catch(() => {
        router.push("/");
      });
  }, [router]);

  async function buy() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/checkout", { method: "POST" });
    const data = await response.json();
    setBusy(false);
    if (data.redirect) {
      router.push(data.redirect);
      return;
    }
    if (data.checkoutUrl) {
      window.location.assign(data.checkoutUrl);
      return;
    }
    setError(data.error || "Checkout is not available yet.");
  }

  async function decline() {
    await fetch("/api/offer/decline", { method: "POST" });
    router.push("/thank-you");
  }

  if (!session) return <FunnelLoading label="Confirming your registration..." />;

  const price = ((session.coursePriceMinor ?? 4900) / 100).toFixed(0);
  const curriculum = session.curriculum?.length ? session.curriculum : specialOffer.curriculum;

  return (
    <>
      <FunnelHeader
        action={
          <button type="button" className="ghost offer-header-skip" onClick={decline}>
            {specialOffer.decline}
          </button>
        }
      />
      <main id="main" className="funnel-shell offer-page drop-anim">
        <section className="offer-hero">
          <div className="wrap offer-hero-grid">
            <div>
              <p className="offer-confirm">
                <Check size={16} aria-hidden />
                {specialOffer.confirmed}
              </p>
              <p className="eyebrow">{specialOffer.before}</p>
              <h1>{specialOffer.title}</h1>
              {specialOffer.body.map((paragraph) => (
                <p className="offer-lede" key={paragraph}>
                  {paragraph}
                </p>
              ))}
            </div>
            <figure className="offer-portrait">
              <Image
                src={brand.founderStory}
                alt="Abel Melendez"
                width={720}
                height={900}
                priority
              />
              <figcaption>Abel Melendez</figcaption>
            </figure>
          </div>
        </section>

        <section className="section offer-body">
          <div className="wrap offer-layout">
            <div className="offer-main">
              {session.specialOfferVideoUrl ? (
                <div className="offer-video panel">
                  <video src={session.specialOfferVideoUrl} controls poster="" />
                </div>
              ) : null}

              <header className="section-head">
                <h2>{specialOffer.benefitsTitle}</h2>
              </header>
              <div className="offer-benefits">
                {specialOffer.benefits.map(([title, body], index) => (
                  <article className="offer-benefit" key={title}>
                    <span className="num-badge">0{index + 1}</span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </article>
                ))}
              </div>

              <article className="offer-curriculum panel">
                <p className="eyebrow">{specialOffer.curriculumNote}</p>
                <h2>Foundational course</h2>
                <ul>
                  {curriculum.map((item) => (
                    <li key={item}>
                      <span className="fit-mark" aria-hidden>
                        <Check size={14} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <aside className="offer-buy panel">
              <p className="eyebrow">Foundational course</p>
              <p className="price">${price}</p>
              <p>{specialOffer.priceNote}</p>
              {error ? <p className="error">{error}</p> : null}
              <button className="cta big" type="button" onClick={buy} disabled={busy}>
                {busy ? "Preparing checkout..." : specialOffer.buy}
              </button>
              <button type="button" className="ghost" onClick={decline}>
                {specialOffer.decline}
              </button>
              <p className="offer-buy-note">{specialOffer.faqs[0][1]}</p>
            </aside>
          </div>
        </section>

        <section className="section offer-faq">
          <div className="wrap faq-wrap">
            <header className="section-head section-head--center">
              <h2>Questions</h2>
            </header>
            <div className="faq">
              {specialOffer.faqs.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <div className="offer-sticky">
        <button className="cta" type="button" onClick={buy} disabled={busy}>
          {busy ? "Preparing checkout..." : specialOffer.buy}
        </button>
      </div>
      <Footer />
    </>
  );
}
