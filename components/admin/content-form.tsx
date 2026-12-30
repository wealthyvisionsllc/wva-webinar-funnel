"use client";

import { useState } from "react";
import type { PublishedContent } from "@/lib/content/published";

export function ContentForm({ initial }: { initial: PublishedContent }) {
  const [content, setContent] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function update<K extends keyof PublishedContent>(key: K, value: PublishedContent[K]) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    });
    setBusy(false);
    setMessage(response.ok ? "Content saved." : "Unable to save content.");
  }

  return (
    <form onSubmit={onSubmit} className="panel card" style={{ display: "grid", gap: 12 }}>
      <label className="field">
        Webinar title
        <input value={content.webinarTitle} onChange={(event) => update("webinarTitle", event.target.value)} />
      </label>
      <label className="field">
        Hero headline
        <input value={content.heroTitle} onChange={(event) => update("heroTitle", event.target.value)} />
      </label>
      <label className="field">
        Hero highlight
        <input value={content.heroAccent} onChange={(event) => update("heroAccent", event.target.value)} />
      </label>
      <label className="field">
        Hero supporting copy
        <textarea value={content.heroBody} onChange={(event) => update("heroBody", event.target.value)} rows={4} />
      </label>
      <label className="field">
        CTA text
        <input value={content.heroCta} onChange={(event) => update("heroCta", event.target.value)} />
      </label>
      <label className="field">
        Founder biography
        <textarea
          value={content.founderBiography}
          onChange={(event) => update("founderBiography", event.target.value)}
          rows={8}
        />
      </label>
      <label className="field">
        Community invitation URL
        <input value={content.communityUrl} onChange={(event) => update("communityUrl", event.target.value)} />
      </label>
      <label className="field">
        Mentorship application URL
        <input value={content.applyUrl} onChange={(event) => update("applyUrl", event.target.value)} />
      </label>
      <label className="field">
        Playbook price in cents
        <input
          type="number"
          value={content.coursePriceMinor}
          onChange={(event) => update("coursePriceMinor", Number(event.target.value))}
        />
      </label>
      <label className="field">
        Playbook checkout URL
        <input value={content.checkoutUrl} onChange={(event) => update("checkoutUrl", event.target.value)} />
      </label>
      <label className="field">
        Playbook access URL
        <input value={content.courseAccessUrl} onChange={(event) => update("courseAccessUrl", event.target.value)} />
      </label>
      <label className="field">
        Special offer video URL
        <input
          value={content.specialOfferVideoUrl}
          onChange={(event) => update("specialOfferVideoUrl", event.target.value)}
        />
      </label>
      <label className="field">
        Confirmation video URL
        <input
          value={content.confirmationVideoUrl}
          onChange={(event) => update("confirmationVideoUrl", event.target.value)}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={content.attendeeResourcesEnabled}
          onChange={(event) => update("attendeeResourcesEnabled", event.target.checked)}
        />
        Show confirmed attendee resources
      </label>
      <label className="field">
        Playbook outline, one item per line
        <textarea
          value={content.curriculum.join("\n")}
          onChange={(event) => update("curriculum", event.target.value.split("\n"))}
          rows={8}
        />
      </label>
      <label className="field">
        FAQs, one question and answer per line separated by |
        <textarea
          value={content.faqs.map(([question, answer]) => `${question} | ${answer}`).join("\n")}
          onChange={(event) =>
            update(
              "faqs",
              event.target.value
                .split("\n")
                .map((line) => line.split("|").map((part) => part.trim()))
                .filter((parts) => parts[0] && parts[1])
                .map((parts) => [parts[0], parts.slice(1).join(" | ")] as [string, string]),
            )
          }
          rows={10}
        />
      </label>
      <button className="cta" type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save content"}
      </button>
      {message && <p className="muted">{message}</p>}
    </form>
  );
}
