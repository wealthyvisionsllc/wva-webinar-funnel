"use client";

import { useEffect, useState } from "react";
import { Footer } from "@/components/layout/footer";
import { Countdown } from "@/components/webinar/countdown";
import type { PublicSession } from "@/types/funnel";

export function LiveClient() {
  const [session, setSession] = useState<PublicSession | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);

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
      .catch(() => undefined);
  }, []);

  return (
    <>
      <main id="main" className="section funnel-page drop-anim">
        <div className="wrap" style={{ maxWidth: 760 }}>
          <p className="eyebrow">Live masterclass</p>
          <h1>The Trading Independence Masterclass</h1>
          {session ? <Countdown session={session} /> : <p>Loading session details...</p>}
          {!allowed && <p>Register to join.</p>}
          {allowed && session?.isLive && joinUrl && (
            <a className="cta" href={joinUrl}>
              Join the Live Masterclass
            </a>
          )}
          {allowed && session?.isLive && !joinUrl && (
            <p>The session is live. Join details will appear here shortly.</p>
          )}
          {allowed && session && !session.isLive && (
            <p>Your seat is reserved. Come back at start time.</p>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
