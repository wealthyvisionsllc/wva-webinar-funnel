"use client";

import { useEffect, useState } from "react";
import { offer } from "@/config/app";
import { landing } from "@/config/content";
import { Footer } from "@/components/layout/footer";
import { FunnelHeader, FunnelLoading } from "@/components/layout/funnel-header";
import { MarketingHeadline } from "@/components/layout/marketing-headline";

export function ReplayClient({
  heroTitle,
  heroAccent,
  webinarTitle,
}: {
  heroTitle: string;
  heroAccent: string;
  webinarTitle: string;
}) {
  const [replay, setReplay] = useState<{ available: boolean; url?: string; title?: string; passcode?: string | null } | null>(null);
  const [applyUrl, setApplyUrl] = useState(offer.applyUrl);

  useEffect(() => {
    fetch("/api/replay")
      .then((response) => response.json())
      .then(setReplay)
      .catch(() => setReplay({ available: false }));
    fetch("/api/content")
      .then((response) => response.json())
      .then((content) => {
        if (content.applyUrl) setApplyUrl(content.applyUrl);
      })
      .catch(() => undefined);
  }, []);

  if (!replay) return <FunnelLoading label="Checking replay availability..." />;

  return (
    <>
      <FunnelHeader
        action={
          <a className="cta" href={applyUrl}>
            Apply for a Strategy Call
          </a>
        }
      />
      <main id="main" className="funnel-shell replay-page drop-anim">
        <section className="section">
          <div className="wrap replay-layout">
            <p className="eyebrow">Replay</p>
            <MarketingHeadline title={heroTitle} accent={heroAccent} />
            <p className="offer-lede">{replay.title || webinarTitle}</p>
            <div className="replay-frame panel">
              {replay.available && replay.url ? (
                /\.(mp4|webm)(\?|$)/i.test(replay.url) ? (
                  <video src={replay.url} controls />
                ) : (
                  <div className="replay-empty">
                    <p>
                      <a className="cta" href={replay.url} target="_blank" rel="noreferrer">
                        Watch the replay
                      </a>
                    </p>
                    {replay.passcode ? <p>Recording passcode: {replay.passcode}</p> : null}
                  </div>
                )
              ) : (
                <div className="replay-empty">
                  <p className="eyebrow">Replay</p>
                  <h2>A replay is not available yet.</h2>
                  <p>If a replay is made available, you&apos;ll find it here.</p>
                </div>
              )}
            </div>
            {replay.available && replay.passcode && /\.(mp4|webm)(\?|$)/i.test(replay.url || "") ? (
              <p>Recording passcode: {replay.passcode}</p>
            ) : null}
            <div className="replay-cta panel">
              <div>
                <p className="eyebrow">Next step</p>
                <h2>Apply for a Strategy Call</h2>
                <p>Mentorship gives you structure, feedback and accountability. It does not guarantee results.</p>
              </div>
              <a className="cta big" href={applyUrl}>
                Apply for a Strategy Call
              </a>
            </div>
            <p className="replay-disclaimer">
              {landing.stories.disclaimer}{" "}
              <a href="/risk">Read the full risk disclosure</a>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
