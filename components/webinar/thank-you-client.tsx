"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { offer } from "@/config/app";
import { Footer } from "@/components/layout/footer";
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
  const confirming = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("purchase") === "confirming";

  useEffect(() => {
    fetch("/api/session")
      .then(async (response) => {
        if (!response.ok) {
          router.push("/");
          return;
        }
        setData(await response.json());
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "thank_you_page_viewed" }),
        });
      })
      .catch(() => {
        router.push("/");
      });
  }, [router]);

  if (!data) return <main className="section wrap">Loading your confirmation...</main>;

  return (
    <>
      <main id="main" className="section funnel-page drop-anim">
        <div className="wrap" style={{ maxWidth: 820 }}>
          {confirming && !data.purchased && (
            <p className="panel card">Confirming payment. Your free seat is already saved.</p>
          )}
          <p className="eyebrow">Registration confirmed</p>
          <h1>
            {data.purchased ? "You're registered. Course access is ready." : "You're registered."}
          </h1>
          <p>{data.firstName ? `${data.firstName}, your seat is saved.` : "Your seat is saved."} Come Sunday ready to build a process.</p>
          <div className="panel card">
            <p>{data.session.displayDateTime}</p>
            <Countdown session={data.session} compact />
          </div>
          {data.confirmationVideoUrl ? (
            <video src={data.confirmationVideoUrl} controls style={{ width: "100%", borderRadius: 18, marginTop: 16 }} />
          ) : null}
          {data.purchased && (
            <div className="panel card" style={{ marginTop: 16 }}>
              <h2>Course access</h2>
              <p>Your course purchase is confirmed.</p>
              {data.courseAccessUrl ? (
                <a className="cta" href={data.courseAccessUrl}>
                  Open Course Access
                </a>
              ) : (
                <p>Access details will follow by email.</p>
              )}
            </div>
          )}
          <div className="cards-3" style={{ marginTop: 24 }}>
            <article className="panel card">
              <h3>Add to calendar</h3>
              <p>
                <a href={data.googleCalendarUrl} target="_blank" rel="noreferrer">
                  Google Calendar
                </a>
              </p>
              <p>
                <a href="/api/calendar">Apple Calendar</a>
              </p>
              <p>
                <a href={data.outlookCalendarUrl} target="_blank" rel="noreferrer">
                  Outlook Calendar
                </a>
              </p>
            </article>
            <article className="panel card">
              <h3>Check your email</h3>
              <p>
                {data.confirmationEmailStatus === "sent" || data.confirmationEmailStatus === "queued"
                  ? "Your confirmation is on the way."
                  : "Need another copy?"}
              </p>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  const response = await fetch("/api/email/resend", { method: "POST" });
                  const payload = await response.json();
                  setResendMessage(response.ok ? "A confirmation email has been queued in ActiveCampaign." : payload.error || "Unable to resend.");
                }}
              >
                Resend confirmation
              </button>
              {resendMessage && <p className="muted">{resendMessage}</p>}
            </article>
            <article className="panel card">
              <h3>Join the community</h3>
              <a className="cta" href={data.communityUrl || offer.communityUrl} target="_blank" rel="noreferrer">
                Join the Free Community
              </a>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
