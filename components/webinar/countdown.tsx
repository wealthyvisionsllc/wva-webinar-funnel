"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { PublicSession } from "@/types/funnel";
import { useUpcomingSession } from "@/components/webinar/session-context";

export { useUpcomingSession };

function subscribe(onStoreChange: () => void) {
  const id = window.setInterval(onStoreChange, 1000);
  return () => window.clearInterval(id);
}

function getSnapshot() {
  return Math.trunc(Date.now() / 1000) * 1000;
}

function getServerSnapshot() {
  return 0;
}

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function Countdown({
  session,
  compact = false,
  variant = "default",
}: {
  session: PublicSession | null;
  compact?: boolean;
  variant?: "default" | "overlay" | "inline";
}) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!session) {
    return variant === "inline" ? null : <p>The next masterclass date will appear here shortly.</p>;
  }

  if (session.status === "canceled") {
    return (
      <div>
        <p className="eyebrow">Session canceled</p>
        <p>
          This session will not take place. <Link href="/">Reserve a seat for the next one</Link>.
        </p>
      </div>
    );
  }

  if (session.isLive) {
    return (
      <div>
        <p className="eyebrow">Live now</p>
        <p>Registered attendees can join from the live page.</p>
      </div>
    );
  }

  const remainingMs = new Date(session.scheduledStartAt).getTime() - (now || Date.parse(session.scheduledStartAt));
  const remaining = parts(remainingMs);
  const units = [
    ["Days", remaining.days],
    ["Hours", remaining.hours],
    ["Min", remaining.minutes],
    ["Sec", remaining.seconds],
  ] as const;

  if (variant === "inline") {
    return (
      <div className="countdown countdown--inline" aria-live="polite">
        <span className="countdown-inline-label">Starts in</span>
        {units.map(([label, value]) => (
          <span className="countdown-inline-unit" key={label}>
            <strong>{String(value).padStart(2, "0")}</strong>
            <span>{label}</span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={variant === "overlay" ? "countdown-overlay" : undefined}>
      {!compact && <p className="eyebrow">Starts in</p>}
      <div className="countdown" aria-live="polite">
        {units.map(([label, value]) => (
          <div className="cd-cell" key={label}>
            <strong>{String(value).padStart(2, "0")}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {!compact && variant !== "overlay" && (
        <p className="muted" style={{ marginBottom: 0 }}>
          {session.displayDateTime}
        </p>
      )}
    </div>
  );
}
