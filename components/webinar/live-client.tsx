"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/app";
import { Footer } from "@/components/layout/footer";
import { FunnelHeader, FunnelLoading } from "@/components/layout/funnel-header";
import { MarketingHeadline } from "@/components/layout/marketing-headline";
import { Countdown } from "@/components/webinar/countdown";
import type { PublicSession } from "@/types/funnel";

export function LiveClient({
  heroTitle,
  heroAccent,
  webinarTitle,
}: {
  heroTitle: string;
  heroAccent: string;
  webinarTitle: string;
}) {
  const [session, setSession] = useState<PublicSession | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([fetch("/api/session"), fetch("/api/live")])
      .then(async ([sessionRes, liveRes]) => {
        if (sessionRes.ok) {
          const data = await sessionRes.json();
          setSession(data.session);
          setAllowed(true);
        }
        if (liveRes.ok) {
          const live = await liveRes.json();
          setJoinUrl(live.joinUrl || null);
          if (live.session) setSession(live.session);
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  if (!ready) return <FunnelLoading label="Loading session details..." />;

  return (
    <>
      <FunnelHeader
        action={
          allowed ? (
            <Link href="/thank-you" className="ghost">
              View confirmation
            </Link>
          ) : (
            <Link href="/" className="cta">
              Reserve My Free Seat
            </Link>
          )
        }
      />
      <main id="main" className="funnel-shell live-page drop-anim">
        <section className="section">
          <div className="wrap live-layout">
            <div>
              <p className="eyebrow">Live masterclass</p>
              <MarketingHeadline title={heroTitle} accent={heroAccent} />
              <p className="offer-lede">
                {webinarTitle}
                {session ? ` · ${session.displayDateTime}` : ""}
              </p>
              <article className="event-panel">
                {session ? <Countdown session={session} /> : <p>The next masterclass date will appear here shortly.</p>}
              </article>
              <div className="live-status panel">
                {!allowed ? <p>Register to join.</p> : null}
                {allowed && session?.isLive && joinUrl ? (
                  <a className="cta big" href={joinUrl}>
                    Join the Live Masterclass
                  </a>
                ) : null}
                {allowed && session?.isLive && !joinUrl ? (
                  <p>The session is live. Join details will appear here shortly.</p>
                ) : null}
                {allowed && session && !session.isLive && session.status !== "canceled" ? <p>Your seat is reserved. Come back at start time.</p> : null}
                {!allowed ? (
                  <Link href="/" className="cta">
                    Reserve My Free Seat
                  </Link>
                ) : null}
              </div>
            </div>
            <figure className="offer-portrait">
              <Image src={brand.founderCrowd} alt="Abel Melendez teaching" width={720} height={900} />
              <figcaption>Abel Melendez</figcaption>
            </figure>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
