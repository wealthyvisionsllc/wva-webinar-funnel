type TokenCache = { token: string; expiresAt: number };
let tokenCache: TokenCache | null = null;

export function zoomConfigured() {
  return Boolean(process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET);
}

export function zoomMeetingId() {
  return process.env.ZOOM_MEETING_ID || "";
}

async function zoomAccessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) return tokenCache.token;
  const account = process.env.ZOOM_ACCOUNT_ID || "";
  const id = process.env.ZOOM_CLIENT_ID || "";
  const secret = process.env.ZOOM_CLIENT_SECRET || "";
  if (!account || !id || !secret) throw new Error("Zoom Server-to-Server credentials are not set");
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const response = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(account)}`,
    { method: "POST", headers: { Authorization: `Basic ${basic}` }, signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) throw new Error(`Zoom OAuth returned ${response.status}`);
  const body = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new Error("Zoom OAuth returned no access token");
  tokenCache = { token: body.access_token, expiresAt: Date.now() + (body.expires_in || 3500) * 1000 };
  return body.access_token;
}

async function zoomFetch(path: string, init: RequestInit = {}) {
  const token = await zoomAccessToken();
  return fetch(`https://api.zoom.us/v2${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
}

export async function findOccurrenceId(meetingId: string, startIso: string) {
  const response = await zoomFetch(`/meetings/${encodeURIComponent(meetingId)}`);
  if (!response.ok) return null;
  const body = (await response.json()) as {
    occurrences?: { occurrence_id?: string; start_time?: string }[];
  };
  const target = Date.parse(startIso);
  const match = (body.occurrences || []).find((item) => Math.abs(Date.parse(item.start_time || "") - target) < 60_000);
  return match?.occurrence_id || null;
}

export async function registerZoomAttendee(input: {
  email: string;
  firstName: string;
  startIso: string;
  occurrenceId?: string | null;
}) {
  const meetingId = zoomMeetingId();
  if (!zoomConfigured() || !meetingId) {
    return { ok: false as const, skipped: true, error: "Zoom is not configured" };
  }
  const occurrenceId = input.occurrenceId || (await findOccurrenceId(meetingId, input.startIso));
  const query = occurrenceId ? `?occurrence_ids=${encodeURIComponent(occurrenceId)}` : "";
  const response = await zoomFetch(`/meetings/${encodeURIComponent(meetingId)}/registrants${query}`, {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      first_name: input.firstName,
      last_name: "Registrant",
    }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Zoom registrant create returned ${response.status}${text ? "" : ""}`);
  }
  const body = (await response.json()) as { id?: string; join_url?: string; registrant_id?: string };
  return {
    ok: true as const,
    registrantId: body.registrant_id || body.id || null,
    joinUrl: body.join_url || null,
    occurrenceId,
    meetingId,
  };
}

export type ZoomRecordingMeeting = {
  id?: string | number;
  uuid?: string;
  start_time?: string;
  share_url?: string;
  password?: string;
  recording_play_passcode?: string;
  recording_files?: { file_type?: string; status?: string }[];
};

export function recordingReady(meeting: ZoomRecordingMeeting) {
  if (!meeting.share_url) return false;
  const files = meeting.recording_files || [];
  if (!files.length) return false;
  return files.every((file) => !file.status || file.status === "completed");
}

export async function listMeetingRecordings(meetingId = zoomMeetingId()) {
  if (!zoomConfigured() || !meetingId) return [];
  const response = await zoomFetch(`/meetings/${encodeURIComponent(meetingId)}/recordings`);
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Zoom recordings returned ${response.status}`);
  const body = (await response.json()) as ZoomRecordingMeeting;
  return body.share_url ? [body] : [];
}

export async function listUserRecordings() {
  if (!zoomConfigured()) return [];
  const response = await zoomFetch("/users/me/recordings?page_size=30");
  if (!response.ok) throw new Error(`Zoom user recordings returned ${response.status}`);
  const body = (await response.json()) as { meetings?: ZoomRecordingMeeting[] };
  const meetingId = zoomMeetingId();
  return (body.meetings || []).filter((meeting) => !meetingId || String(meeting.id) === String(meetingId));
}
