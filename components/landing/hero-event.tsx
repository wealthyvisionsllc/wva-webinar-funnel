"use client";

import { Countdown, useUpcomingSession } from "@/components/webinar/countdown";

export function HeroEvent() {
  const session = useUpcomingSession();
  return (
    <div className="event-meta">
      <div>Hosted by Abel Melendez</div>
      <div>{session ? session.displayDate : "Next Sunday"}</div>
      <div>8:00 PM Eastern · Live online · Completely free</div>
    </div>
  );
}

export function HeroCountdown() {
  const session = useUpcomingSession();
  return <Countdown session={session} variant="overlay" />;
}
