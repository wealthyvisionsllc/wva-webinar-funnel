"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { brand, offer } from "@/config/app";
import { landing, specialOffer } from "@/config/content";
import { IceChart } from "@/components/landing/ice-chart";
import { FunnelLoading } from "@/components/layout/funnel-header";
import { Countdown } from "@/components/webinar/countdown";
import type { PublicSession } from "@/types/funnel";

type SessionPayload = {
  authenticated: boolean;
  firstName?: string;
  purchased?: boolean;
  curriculum?: string[];
  coursePriceMinor?: number;
  specialOfferVideoUrl?: string;
  session?: PublicSession;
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

  const price = ((session.coursePriceMinor ?? offer.priceMinor) / 100).toFixed(0);
  const curriculum = session.curriculum?.length ? session.curriculum : specialOffer.curriculum;
  const buyLabel = busy ? "Preparing checkout..." : specialOffer.buy;

  return (
    <>
      <header className="oto-top">
        <Link href="/" className="logo" aria-label="Wealthy Visions Academy home">
          <Image src={brand.logoMark} alt="" width={42} height={30} />
          <Image src={brand.logoWordmark} alt="Wealthy Visions Academy" width={132} height={62} />
        </Link>
      </header>
      <main id="main" className="oto-page drop-anim">
        <section className="oto-hero">
          <div className="wrap">
            <div className="oto-wait">
              <p>
                <strong>{specialOffer.confirmed}</strong>
                <span>{specialOffer.before}</span>
              </p>
              <span>{specialOffer.body[0]}</span>
            </div>
            <div className="oto-hero-grid">
              <div className="oto-hero-copy">
                <h1>{specialOffer.title}</h1>
                <p>{specialOffer.body[0]}</p>
                <div className="oto-hero-timer">
                  <p className="eyebrow">Free live event · Sunday @ 8PM EST</p>
                  <Countdown session={session.session || null} compact />
                </div>
                <button className="cta big" type="button" onClick={buy} disabled={busy}>
                  {buyLabel}
                </button>
                <p className="oto-price-note">{specialOffer.priceNote}</p>
                <button type="button" className="oto-decline" onClick={decline}>
                  {specialOffer.decline}
                </button>
              </div>
              {session.specialOfferVideoUrl ? (
                <div className="offer-video panel">
                  <video src={session.specialOfferVideoUrl} controls poster="" />
                </div>
              ) : (
                <figure className="oto-product oto-product--chart panel">
                  <div className="ice-chart-meta">
                    <span>ICE Method</span>
                    <span>Illustrative chart</span>
                  </div>
                  <IceChart stage={2} />
                  <figcaption>{landing.ice.principle}</figcaption>
                </figure>
              )}
            </div>
          </div>
        </section>

        <section className="oto-block oto-compare-band">
          <div className="wrap">
            <header className="oto-head">
              <p className="eyebrow">{specialOffer.before}</p>
              <h2>{landing.fit.title}</h2>
            </header>
            <div className="oto-compare">
              <article className="oto-compare-card oto-compare-card--no">
                <h3>This is not for you if:</h3>
                <ul>
                  {landing.fit.no.map((item) => (
                    <li key={item}>
                      <span className="fit-mark" aria-hidden>
                        <X size={14} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
              <span className="oto-vs" aria-hidden>
                VS
              </span>
              <article className="oto-compare-card oto-compare-card--yes">
                <h3>This is for you if:</h3>
                <ul>
                  {landing.fit.yes.map((item) => (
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
          </div>
        </section>

        <section className="oto-block">
          <div className="wrap">
            <header className="oto-head">
              <p className="eyebrow">{specialOffer.benefitsTitle}</p>
              <h2>{specialOffer.title}</h2>
            </header>
            <div className="oto-modules">
              <article className="oto-module panel">
                <div className="oto-module-visual oto-module-visual--chart">
                  <IceChart stage={2} />
                </div>
                <p className="eyebrow">{specialOffer.curriculumNote}</p>
                <h3>{specialOffer.title}</h3>
                <ol>
                  {curriculum.map((item, index) => (
                    <li key={item}>
                      <span>0{index + 1}</span>
                      {item}
                    </li>
                  ))}
                </ol>
              </article>
              <article className="oto-module panel">
                <div className="oto-module-visual oto-module-visual--grid">
                  {specialOffer.benefits.map(([title]) => (
                    <div key={title}>{title}</div>
                  ))}
                </div>
                <p className="eyebrow">{specialOffer.benefitsTitle}</p>
                <h3>{specialOffer.title}</h3>
                <ol>
                  {specialOffer.benefits.map(([title, body], index) => (
                    <li key={title}>
                      <span>0{index + 1}</span>
                      <span>
                        <strong>{title}.</strong> {body}
                      </span>
                    </li>
                  ))}
                </ol>
              </article>
            </div>
          </div>
        </section>

        <section className="oto-block">
          <div className="wrap oto-order panel">
            <p className="eyebrow">{specialOffer.title}</p>
            <div className="oto-order-row">
              <div>
                <strong>{specialOffer.title}</strong>
                <p>{specialOffer.priceNote}</p>
              </div>
              <strong>${price}</strong>
            </div>
            <div className="oto-order-total">
              <span>Total due today</span>
              <strong>${price}</strong>
            </div>
            <ul className="oto-order-points">
              <li>
                <Check size={16} aria-hidden />
                One payment of $27.
              </li>
              <li>
                <Check size={16} aria-hidden />
                Your free registration is already saved.
              </li>
              <li>
                <Check size={16} aria-hidden />
                This is the ICE Method Trading Playbook.
              </li>
            </ul>
            {error ? <p className="error">{error}</p> : null}
            <button className="cta big" type="button" onClick={buy} disabled={busy}>
              {buyLabel}
            </button>
            <button type="button" className="oto-decline" onClick={decline}>
              {specialOffer.decline}
            </button>
          </div>
        </section>

        <section className="oto-block oto-faq">
          <div className="wrap faq-wrap">
            <header className="oto-head">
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
            <p className="replay-disclaimer">
              {landing.footerRisk} <Link href="/risk">Risk Disclosure</Link>
            </p>
          </div>
        </section>
      </main>
      <div className="offer-sticky">
        <button className="cta" type="button" onClick={buy} disabled={busy}>
          {buyLabel}
        </button>
      </div>
    </>
  );
}
