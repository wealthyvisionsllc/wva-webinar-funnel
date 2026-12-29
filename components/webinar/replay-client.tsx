"use client";

import { useEffect, useState } from "react";
import { offer } from "@/config/app";
import { landing } from "@/config/content";
import { Footer } from "@/components/layout/footer";

export function ReplayClient() {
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

  return (
    <>
      <main id="main" className="section funnel-page drop-anim">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <p className="eyebrow">Replay</p>
          <h1>{replay?.title || "The Trading Independence Masterclass"}</h1>
          {!replay && <p>Checking replay availability...</p>}
          {replay && !replay.available && <p>A replay is not available yet.</p>}
          {replay?.available && replay.url && (
            <>
              {/\.(mp4|webm)(\?|$)/i.test(replay.url) ? (
                <video src={replay.url} controls style={{ width: "100%", borderRadius: 18 }} />
              ) : (
                <p>
                  <a className="cta" href={replay.url} target="_blank" rel="noreferrer">
                    Watch the replay
                  </a>
                </p>
              )}
              {replay.passcode ? <p>Recording passcode: {replay.passcode}</p> : null}
            </>
          )}
          <a className="cta" href={applyUrl}>
            Apply for a Strategy Call
          </a>
          <p>{landing.stories.disclaimer}</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
