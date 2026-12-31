import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  cancelSessionCommunications,
  createSpecialSession,
  getSession,
  rescheduleSessionCommunications,
  updateSession,
} from "@/lib/db/repo";
import { parseDateTimeLocal } from "@/lib/webinar/timezone";
import { webinarDefaults } from "@/config/app";

const schema = z.object({
  action: z.enum(["cancel", "restore", "update", "create", "status"]),
  id: z.string().uuid().optional(),
  title: z.string().min(3).max(120).optional(),
  startLocal: z.string().optional(),
  durationMinutes: z.number().int().min(15).max(480).optional(),
  cutoffMinutes: z.number().int().min(0).max(10080).optional(),
  status: z.enum(["scheduled", "registration_open", "registration_closed", "live", "completed", "canceled"]).optional(),
  replayEnabled: z.boolean().optional(),
  replayUrl: z.string().url().or(z.literal("")).optional(),
  joinUrl: z.string().url().or(z.literal("")).optional(),
  confirm: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid session update." }, { status: 400 });
  }

  const input = parsed.data;

  if (input.action === "create") {
    if (!input.startLocal) return NextResponse.json({ error: "Start time is required." }, { status: 400 });
    const start = parseDateTimeLocal(input.startLocal);
    const session = await createSpecialSession({
      title: input.title || webinarDefaults.title,
      scheduledStartAt: start.toISOString(),
      durationMinutes: input.durationMinutes || webinarDefaults.durationMinutes,
    });
    return NextResponse.json({ ok: true, session });
  }

  if (!input.id) return NextResponse.json({ error: "Session id is required." }, { status: 400 });
  const current = await getSession(input.id);
  if (!current) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  if (input.action === "cancel") {
    if (!input.confirm) return NextResponse.json({ error: "Canceling a session requires confirmation." }, { status: 400 });
    const session = await updateSession(current.id, { status: "canceled", override_kind: "canceled" });
    await cancelSessionCommunications(current.id);
    return NextResponse.json({ ok: true, session });
  }

  if (input.action === "restore") {
    if (current.overrideKind !== "canceled") {
      return NextResponse.json({ error: "Only a canceled session can be restored." }, { status: 409 });
    }
    const session = await updateSession(current.id, {
      status: "registration_open",
      override_kind: current.slug.startsWith("special-") ? "special" : "rescheduled",
    });
    await rescheduleSessionCommunications(session, { restore: true });
    return NextResponse.json({ ok: true, session });
  }

  if (input.action === "status") {
    if (!input.status) return NextResponse.json({ error: "Status is required." }, { status: 400 });
    const session = await updateSession(current.id, { status: input.status });
    return NextResponse.json({ ok: true, session });
  }

  const patch: Record<string, unknown> = {};
  if (input.title) patch.title = input.title;
  if (input.durationMinutes) patch.duration_minutes = input.durationMinutes;
  if (typeof input.replayEnabled === "boolean") {
    patch.replay_enabled = input.replayEnabled;
    patch.replay_published = input.replayEnabled && Boolean(current.replayShareUrl);
  }
  if (typeof input.replayUrl === "string") patch.replay_url = input.replayUrl || null;
  if (typeof input.joinUrl === "string") {
    patch.secure_access_configuration = {
      ...(current.secureAccessConfiguration || {}),
      attendeeJoinUrl: input.joinUrl || null,
    };
  }
  if (input.startLocal) {
    if (current.overrideKind === "canceled") {
      return NextResponse.json({ error: "Restore this session before rescheduling it." }, { status: 409 });
    }
    if (!input.confirm) {
      return NextResponse.json({ error: "Rescheduling a session requires confirmation." }, { status: 400 });
    }
    const start = parseDateTimeLocal(input.startLocal);
    patch.scheduled_start_at = start.toISOString();
    patch.override_kind = current.overrideKind === "special" ? "special" : "rescheduled";
    if (typeof input.cutoffMinutes !== "number" && current.registrationClosesAt) {
      const shift = start.getTime() - new Date(current.scheduledStartAt).getTime();
      patch.registration_closes_at = new Date(new Date(current.registrationClosesAt).getTime() + shift).toISOString();
    }
    if (typeof input.cutoffMinutes === "number") {
      patch.registration_closes_at = new Date(start.getTime() - input.cutoffMinutes * 60_000).toISOString();
    }
  } else if (typeof input.cutoffMinutes === "number") {
    const start = new Date(current.scheduledStartAt);
    patch.registration_closes_at = new Date(start.getTime() - input.cutoffMinutes * 60_000).toISOString();
  }

  const session = await updateSession(current.id, patch);
  if (input.startLocal) await rescheduleSessionCommunications(session);
  return NextResponse.json({ ok: true, session });
}
