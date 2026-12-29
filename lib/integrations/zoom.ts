import {
  recordingReady,
  selectLatestCompleted,
  type ZoomRecordingMeeting,
} from "@/lib/zoom/replay";

export type { ZoomRecordingMeeting };
export { recordingReady, selectLatestCompleted };

type TokenCache = { token: string; expiresAt: number };
let tokenCache: TokenCache | null = null;

export function zoomConfigured() {
  return Boolean(process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET);
}

export function zoomMeetingId() {
  return String(process.env.ZOOM_MEETING_ID || "").replace(/\s+/g, "");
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

function monthWindows(now = new Date()) {
  const windows: { from: string; to: string }[] = [];
  for (let index = 0; index < 4; index += 1) {
    const to = new Date(now);
    to.setUTCDate(to.getUTCDate() - index * 28);
    const from = new Date(to);
    from.setUTCDate(from.getUTCDate() - 27);
    windows.push({ from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) });
  }
  return windows;
}

export async function listMeetingRecordings(meetingId = zoomMeetingId()) {
  if (!zoomConfigured() || !meetingId) return [];
  const meetings: ZoomRecordingMeeting[] = [];
  let hostId = "";
  const latest = await zoomFetch(`/meetings/${encodeURIComponent(meetingId)}/recordings`);
  if (latest.ok) {
    const body = (await latest.json()) as ZoomRecordingMeeting;
    meetings.push(body);
    hostId = body.host_id || "";
  } else if (latest.status !== 404) {
    throw new Error(`Zoom recordings returned ${latest.status}`);
  }
  if (!hostId) {
    const meeting = await zoomFetch(`/meetings/${encodeURIComponent(meetingId)}`);
    if (meeting.ok) hostId = ((await meeting.json()) as { host_id?: string }).host_id || "";
  }
  if (hostId) {
    for (const window of monthWindows()) {
      const listed = await zoomFetch(
        `/users/${encodeURIComponent(hostId)}/recordings?meeting_id=${encodeURIComponent(meetingId)}&from=${window.from}&to=${window.to}&page_size=30`,
      );
      if (listed.status === 401 || listed.status === 403) break;
      if (!listed.ok) continue;
      const body = (await listed.json()) as { meetings?: ZoomRecordingMeeting[] };
      meetings.push(...(body.meetings || []));
    }
  }
  const unique = new Map<string, ZoomRecordingMeeting>();
  for (const meeting of meetings) {
    const key = String(meeting.uuid || meeting.start_time || meeting.share_url || "");
    if (key) unique.set(key, meeting);
  }
  return [...unique.values()];
}

export async function listUserRecordings() {
  return listMeetingRecordings();
}

export async function latestCompletedRecording(meetingId = zoomMeetingId()) {
  const recordings = await listMeetingRecordings(meetingId);
  return selectLatestCompleted(recordings, meetingId);
}
