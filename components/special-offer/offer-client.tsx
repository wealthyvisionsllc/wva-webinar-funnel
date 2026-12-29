"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { brand } from "@/config/app";
import { landing, specialOffer } from "@/config/content";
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

  const price = ((session.coursePriceMinor ?? 4900) / 100).toFixed(0);
  const curriculum = session.curriculum?.length ? session.curriculum : specialOffer.curriculum;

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
          <div className="wrap oto-narrow">
            <div className="oto-wait">
              <p>
                <strong>{specialOffer.confirmed}</strong> {specialOffer.before}
              </p>
              <span>{specialOffer.body[0]}</span>
            </div>
            <h1>{specialOffer.title}</h1>
            {session.specialOfferVideoUrl ? (
              <div className="offer-video panel">
                <video src={session.specialOfferVideoUrl} controls poster="" />
              </div>
            ) : (
              <figure className="oto-product">
                <Image src={brand.founderStory} alt="Abel Melendez" width={720} height={900} priority />
                <figcaption>Abel Melendez</figcaption>
              </figure>
            )}
            <button className="cta big" type="button" onClick={buy} disabled={busy}>
              {busy ? "Preparing checkout..." : specialOffer.buy}
            </button>
            <p className="oto-price-note">{specialOffer.priceNote}</p>
          </div>
        </section>

        <section className="section oto-compare-band">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow">{specialOffer.before}</p>
              <h2>{landing.fit.title}</h2>
            </header>
            <div className="oto-compare">
              <article className="oto-compare-card oto-compare-card--no">
                <div className="oto-compare-head">
                  <h3>This is not for you if:</h3>
                </div>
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
                <div className="oto-compare-head">
                  <h3>This is for you if:</h3>
                </div>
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
            <p className="oto-compare-note">Your free registration is already saved.</p>
          </div>
        </section>

        <section className="section">
          <div className="wrap oto-narrow center">
            <p className="eyebrow">Free live event · Sunday @ 8PM EST</p>
            <Countdown session={session.session || null} />
            <div className="section-cta section-cta--center">
              <button className="cta big" type="button" onClick={buy} disabled={busy}>
                {busy ? "Preparing checkout..." : specialOffer.buy}
              </button>
            </div>
          </div>
        </section>

        <section className="section oto-get">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow">{specialOffer.benefitsTitle}</p>
              <h2>Foundational course</h2>
              <p>{specialOffer.body[0]}</p>
            </header>
            <div className="oto-modules">
              <article className="oto-module panel">
                <div className="oto-module-visual">
                  <Image src="/images/pillars/market.jpg" alt="" width={640} height={480} />
                </div>
                <p className="eyebrow">{specialOffer.curriculumNote}</p>
                <h3>Foundational course</h3>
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

        <section className="section">
          <div className="wrap oto-order panel">
            <p className="eyebrow">Foundational course</p>
            <div className="oto-order-row">
              <div>
                <strong>Foundational course</strong>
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
                One payment of $49.
              </li>
              <li>
                <Check size={16} aria-hidden />
                Your free registration is already saved.
              </li>
              <li>
                <Check size={16} aria-hidden />
                This is the foundational course.
              </li>
            </ul>
            {error ? <p className="error">{error}</p> : null}
            <button className="cta big" type="button" onClick={buy} disabled={busy}>
              {busy ? "Preparing checkout..." : specialOffer.buy}
            </button>
            <button type="button" className="oto-decline" onClick={decline}>
              {specialOffer.decline}
            </button>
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
            <p className="replay-disclaimer">
              {landing.footerRisk} <Link href="/risk">Risk Disclosure</Link>
            </p>
          </div>
        </section>
      </main>
      <div className="offer-sticky">
        <button className="cta" type="button" onClick={buy} disabled={busy}>
          {busy ? "Preparing checkout..." : specialOffer.buy}
        </button>
      </div>
    </>
  );
}
