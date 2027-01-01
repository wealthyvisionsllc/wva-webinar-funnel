export type RegistrationAlert = {
  firstName: string;
  email: string;
  sessionStartIso: string;
  source?: string | null;
  campaign?: string | null;
  total?: number | null;
};

/** Only Discord and Slack incoming webhooks, so a mistyped setting cannot send registrant details elsewhere. */
export function alertChannel(url: string): "discord" | "slack" | null {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== "https:") return null;
    if ((hostname === "discord.com" || hostname === "discordapp.com") && pathname.startsWith("/api/webhooks/")) return "discord";
    if (hostname === "hooks.slack.com" && pathname.startsWith("/services/")) return "slack";
  } catch {
    // Not a URL.
  }
  return null;
}

// Names and campaign values come from the public form. Keep them as plain text
// so they cannot add links, formatting or mentions.
function plain(value: string) {
  return value.replace(/[\r\n\t]+/g, " ").replace(/[<>&*`~|[\]()\\]/g, "").trim().slice(0, 120);
}

export function alertText(alert: RegistrationAlert) {
  const start = new Date(alert.sessionStartIso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const source = [alert.source, alert.campaign].filter((value): value is string => Boolean(value)).map(plain).join(" / ");
  return [
    `New webinar registration: ${plain(alert.firstName)}`,
    `Email: ${plain(alert.email)}`,
    `Session: ${start} ET`,
    `Came from: ${source || "direct or unknown"}`,
    ...(alert.total ? [`Total registered for this session: ${alert.total}`] : []),
  ].join("\n");
}

/** Never throws: an alert problem must not affect a registration. */
export async function sendRegistrationAlert(alert: RegistrationAlert) {
  const url = process.env.REGISTRATION_ALERT_WEBHOOK_URL?.trim();
  if (!url) return { ok: false, skipped: true };
  const channel = alertChannel(url);
  if (!channel) {
    console.error("registration_alert_failed", "unsupported webhook URL");
    return { ok: false, skipped: true };
  }
  const text = alertText(alert);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(channel === "discord" ? { content: text, allowed_mentions: { parse: [] } } : { text }),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      console.error("registration_alert_failed", response.status);
      return { ok: false, skipped: false };
    }
    return { ok: true, skipped: false };
  } catch (error) {
    // Log the kind only. Error messages can contain the private webhook address.
    console.error("registration_alert_failed", error instanceof Error ? error.name : "unknown");
    return { ok: false, skipped: false };
  }
}
