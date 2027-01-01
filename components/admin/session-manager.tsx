"use client";

import { webinarDefaults } from "@/config/app";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { WebinarSession } from "@/types/funnel";
import { formatEasternDateTime, toDateTimeLocalValue } from "@/lib/webinar/timezone";
import { deriveSessionStatus } from "@/lib/webinar/schedule";

export function SessionManager({ sessions }: { sessions: WebinarSession[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [creating, setCreating] = useState({ title: webinarDefaults.title as string, startLocal: "", durationMinutes: 90 });

  async function send(body: Record<string, unknown>) {
    setMessage("");
    const response = await fetch("/api/admin/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Unable to update the session.");
      return;
    }
    setMessage("Session updated.");
    router.refresh();
  }

  return (
    <div>
      {message && <p className="muted">{message}</p>}
      <article className="panel card" style={{ marginBottom: 20 }}>
        <h2>Create a special session</h2>
        <form
          className="session-actions"
          onSubmit={(event) => {
            event.preventDefault();
            void send({ action: "create", ...creating });
          }}
        >
          <label className="field">
            Title
            <input value={creating.title} onChange={(event) => setCreating({ ...creating, title: event.target.value })} />
          </label>
          <label className="field">
            Start (Eastern Time)
            <input
              type="datetime-local"
              value={creating.startLocal}
              onChange={(event) => setCreating({ ...creating, startLocal: event.target.value })}
              required
            />
          </label>
          <label className="field">
            Duration (minutes)
            <input
              type="number"
              value={creating.durationMinutes}
              onChange={(event) => setCreating({ ...creating, durationMinutes: Number(event.target.value) })}
            />
          </label>
          <button className="cta" type="submit">
            Create session
          </button>
        </form>
      </article>

      {sessions.map((session) => (
        <SessionCard key={session.id} session={session} onSend={send} />
      ))}
    </div>
  );
}

function SessionCard({
  session,
  onSend,
}: {
  session: WebinarSession;
  onSend: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [startLocal, setStartLocal] = useState(toDateTimeLocalValue(session.scheduledStartAt, session.timezone));
  const [durationMinutes, setDurationMinutes] = useState(session.durationMinutes);
  const [cutoffMinutes, setCutoffMinutes] = useState(0);
  // Null until the box is clicked, so saving another field from a page opened
  // before the replay went out does not take it down again.
  const [replayChoice, setReplayChoice] = useState<boolean | null>(null);
  const replayEnabled = replayChoice ?? (session.replayEnabled || session.replayPublished);
  const [replayUrl, setReplayUrl] = useState(session.replayUrl || "");
  const [joinUrl, setJoinUrl] = useState(
    typeof session.secureAccessConfiguration?.attendeeJoinUrl === "string"
      ? session.secureAccessConfiguration.attendeeJoinUrl
      : "",
  );

  return (
    <article className="panel card" style={{ marginBottom: 16 }}>
      <p className="eyebrow">{deriveSessionStatus(session)}</p>
      <h2>{session.title}</h2>
      <p>{formatEasternDateTime(session.scheduledStartAt, session.timezone)}</p>
      <p className="muted">Stored status: {session.status}. Override: {session.overrideKind}.</p>
      <form
        className="session-actions"
        onSubmit={(event) => {
          event.preventDefault();
          const rescheduled = startLocal !== toDateTimeLocalValue(session.scheduledStartAt, session.timezone);
          if (rescheduled && !window.confirm("Reschedule this session and update pending reminders?")) return;
          void onSend({
            action: "update",
            id: session.id,
            startLocal: rescheduled ? startLocal : undefined,
            durationMinutes,
            cutoffMinutes,
            replayEnabled: replayChoice ?? undefined,
            replayUrl,
            joinUrl,
            confirm: rescheduled,
          });
        }}
      >
        <label className="field">
          Start (Eastern Time)
          <input type="datetime-local" value={startLocal} onChange={(event) => setStartLocal(event.target.value)} />
        </label>
        <label className="field">
          Duration (minutes)
          <input type="number" value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} />
        </label>
        <label className="field">
          Registration cutoff (minutes before start)
          <input type="number" value={cutoffMinutes} onChange={(event) => setCutoffMinutes(Number(event.target.value))} />
        </label>
        <label className="field">
          Attendee join URL
          <input value={joinUrl} onChange={(event) => setJoinUrl(event.target.value)} placeholder="https://" />
        </label>
        <label className="check">
          <input type="checkbox" checked={replayEnabled} onChange={(event) => setReplayChoice(event.target.checked)} />
          <span>Show replay</span>
        </label>
        <p className="muted">
          {session.replayShareUrl ? (
            <a href={session.replayShareUrl} target="_blank" rel="noreferrer">
              Zoom recording found
            </a>
          ) : (
            "The Zoom recording is published automatically once Zoom finishes it."
          )}
        </p>
        <label className="field">
          Replay URL (optional, used instead of the Zoom recording)
          <input value={replayUrl} onChange={(event) => setReplayUrl(event.target.value)} placeholder="https://" />
        </label>
        <button className="cta" type="submit">
          Save session
        </button>
      </form>
      <div className="session-actions">
        <button className="ghost" type="button" onClick={() => void onSend({ action: "status", id: session.id, status: "live" })}>
          Mark live
        </button>
        <button className="ghost" type="button" onClick={() => void onSend({ action: "status", id: session.id, status: "completed" })}>
          Mark completed
        </button>
        {session.overrideKind === "canceled" ? (
          <button className="ghost" type="button" onClick={() => void onSend({ action: "restore", id: session.id })}>
            Restore session
          </button>
        ) : null}
        <button
          className="ghost"
          type="button"
          onClick={() => {
            if (!window.confirm("Cancel this session? Existing registrations will be preserved and pending reminders will be canceled.")) return;
            void onSend({ action: "cancel", id: session.id, confirm: true });
          }}
        >
          Cancel session
        </button>
      </div>
    </article>
  );
}
