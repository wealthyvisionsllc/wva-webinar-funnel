"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Mail, Users } from "lucide-react";
import { offer, webinarDefaults } from "@/config/app";
import { Footer } from "@/components/layout/footer";
import { FunnelHeader, FunnelLoading } from "@/components/layout/funnel-header";
import { Countdown } from "@/components/webinar/countdown";
import type { PublicSession } from "@/types/funnel";

type Payload = {
  firstName: string;
  session: PublicSession;
  purchased: boolean;
  courseAccessUrl: string | null;
  confirmationEmailStatus: string;
  googleCalendarUrl: string;
  outlookCalendarUrl: string;
  communityUrl?: string;
  confirmationVideoUrl?: string;
};

export function ThankYouClient() {
  const router = useRouter();
  const [data, setData] = useState<Payload | null>(null);
  const [resendMessage, setResendMessage] = useState("");
  const confirming =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("purchase") === "confirming";

  useEffect(() => {
    const waiting = new URLSearchParams(window.location.search).get("purchase") === "confirming";
    let cancelled = false;
    let attempts = 0;

    async function loadSession() {
      const response = await fetch("/api/session");
      if (!response.ok) {
        router.push("/");
        return;
      }
      const payload = (await response.json()) as Payload;
      if (cancelled) return;
      setData(payload);
      if (attempts === 0) {
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "thank_you_page_viewed" }),
        });
      }
      if (waiting && !payload.purchased && attempts < 10) {
        attempts += 1;
        window.setTimeout(() => {
          void loadSession();
        }, 2000);
      }
    }

    void loadSession().catch(() => {
      router.push("/");
    });

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!data) return <FunnelLoading label="Loading your confirmation..." />;

  const emailSent = ["sent", "queued"].includes(data.confirmationEmailStatus);

  return (
    <>
      <FunnelHeader
        action={
          <a className="cta" href="/live">
            Open live page
          </a>
        }
      />
      <main id="main" className="funnel-shell thank-page drop-anim">
        <section className="thank-hero">
          <div className="wrap">
            {confirming && !data.purchased ? (
              <p className="offer-confirm">Confirming payment. Your free seat is already saved.</p>
            ) : (
              <p className="offer-confirm">Registration confirmed</p>
            )}
            <h1>{data.purchased ? "You're registered. Playbook access is ready." : "You're registered."}</h1>
            <p className="offer-lede">
              {data.firstName ? `${data.firstName}, your seat is saved.` : "Your seat is saved."} Before Sunday, write down the trading rule you break most often, or the one question you most want answered.
            </p>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <article className="event-panel">
              <div>
                <p className="eyebrow">Free live event · Sunday @ 8PM EST</p>
                <h2>{webinarDefaults.title}</h2>
                <p>{data.session.displayDateTime}</p>
              </div>
              <Countdown session={data.session} />
            </article>

            {data.confirmationVideoUrl ? (
              <div className="offer-video panel">
                <video src={data.confirmationVideoUrl} controls />
              </div>
            ) : null}

            {data.purchased ? (
              <article className="panel thank-course">
                <p className="eyebrow">ICE Method Trading Playbook</p>
                <h2>Playbook access</h2>
                <p>Your playbook purchase is confirmed.</p>
                {data.courseAccessUrl ? (
                  <a className="cta" href={data.courseAccessUrl}>
                    Open Playbook Access
                  </a>
                ) : (
                  <p>Access details will follow by email.</p>
                )}
              </article>
            ) : null}

            <div className="thank-steps">
              <article className="thank-step panel">
                <span className="thank-icon" aria-hidden>
                  <CalendarDays size={20} />
                </span>
                <h3>Add to calendar</h3>
                <div className="thank-links">
                  <a href={data.googleCalendarUrl} target="_blank" rel="noreferrer">
                    Google Calendar
                  </a>
                  <a href="/api/calendar">Apple Calendar</a>
                  <a href={data.outlookCalendarUrl} target="_blank" rel="noreferrer">
                    Outlook Calendar
                  </a>
                </div>
              </article>
              <article className="thank-step panel">
                <span className="thank-icon" aria-hidden>
                  <Mail size={20} />
                </span>
                <h3>{emailSent ? "Check your email" : "Keep your link"}</h3>
                <p>
                  {emailSent
                    ? "Your confirmation is on the way."
                    : "Your seat is saved. Add the event to your calendar so you have the link."}
                </p>
                {emailSent ? (
                  <button
                    type="button"
                    className="ghost"
                    onClick={async () => {
                      const response = await fetch("/api/email/resend", { method: "POST" });
                      const payload = await response.json();
                      setResendMessage(response.ok ? "A confirmation email is on the way." : payload.error || "Unable to resend.");
                    }}
                  >
                    Resend confirmation
                  </button>
                ) : null}
                {resendMessage ? <p className="muted">{resendMessage}</p> : null}
              </article>
              <article className="thank-step panel">
                <span className="thank-icon" aria-hidden>
                  <Users size={20} />
                </span>
                <h3>Join the community</h3>
                <a className="cta" href={data.communityUrl || offer.communityUrl} target="_blank" rel="noreferrer">
                  Join the Free Community
                </a>
              </article>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
