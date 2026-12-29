"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { specialOffer } from "@/config/content";
import { Footer } from "@/components/layout/footer";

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

  if (!session) return <main className="section wrap">Confirming your registration...</main>;

  return (
    <>
      <main id="main" className="section funnel-page drop-anim">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <p className="eyebrow">{specialOffer.confirmed}</p>
          <h1>{specialOffer.title}</h1>
          {specialOffer.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {session.specialOfferVideoUrl ? (
            <video src={session.specialOfferVideoUrl} controls poster="" style={{ width: "100%", borderRadius: 18, margin: "16px 0" }} />
          ) : null}
          <article className="panel card">
            <p className="eyebrow">{specialOffer.curriculumNote}</p>
            <h2>Foundational course</h2>
            <ul>
              {(session.curriculum?.length ? session.curriculum : specialOffer.curriculum).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <h2>{specialOffer.benefitsTitle}</h2>
          <div className="cards-2">
            {specialOffer.benefits.map(([title, body]) => (
              <article className="panel card" key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
          <div className="panel card" style={{ marginTop: 24 }}>
            <p className="price">${((session.coursePriceMinor ?? 4900) / 100).toFixed(0)}</p>
            <p>{specialOffer.priceNote}</p>
            {error && <p className="error">{error}</p>}
            <button className="cta" type="button" onClick={buy} disabled={busy} style={{ width: "100%" }}>
              {busy ? "Preparing checkout..." : specialOffer.buy}
            </button>
            <p>
              <button type="button" className="ghost" onClick={decline} style={{ width: "100%", marginTop: 12 }}>
                {specialOffer.decline}
              </button>
            </p>
          </div>
          <div className="faq">
            {specialOffer.faqs.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
