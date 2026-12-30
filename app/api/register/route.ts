import { NextResponse } from "next/server";
import { setRegistrationCookie } from "@/lib/auth/registration";
import {
  getAssignableSession,
  hitRateLimit,
  recordEvent,
  registerForSession,
  scheduleReminders,
  updateRegistration,
  upsertContact,
} from "@/lib/db/repo";
import { provisionZoomRegistration } from "@/lib/integrations/zoom";
import { syncRegistrationEmail } from "@/lib/integrations/email";
import { syncRegistrationToCrm } from "@/lib/integrations/crm";
import { normalizePhone, registrationSchema } from "@/lib/validation";
import { isRegistrationOpen } from "@/lib/webinar/schedule";

function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const allowed = await hitRateLimit(`register:${clientIp(request)}`, 8, 10 * 60_000);
    if (!allowed) {
      return NextResponse.json({ error: "Please wait a few minutes before trying again." }, { status: 429 });
    }

    const json = await request.json();
    const parsed = registrationSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check the form and try again." },
        { status: 400 },
      );
    }
    if (parsed.data.website) {
      return NextResponse.json({ error: "Unable to complete registration." }, { status: 400 });
    }

    const session = await getAssignableSession();
    if (!session) {
      return NextResponse.json({ error: "Registration is not available for the current session." }, { status: 409 });
    }
    if (!isRegistrationOpen(session)) {
      return NextResponse.json({ error: "Registration for this session is closed." }, { status: 409 });
    }

    const contact = await upsertContact({
      firstName: parsed.data.firstName,
      email: parsed.data.email,
      phone: normalizePhone(parsed.data.phone),
      emailMarketingConsent: Boolean(parsed.data.emailMarketingConsent),
      smsMarketingConsent: Boolean(parsed.data.smsMarketingConsent),
      attribution: parsed.data.attribution || {},
    });

    const { registration, token, duplicate } = await registerForSession({
      contact,
      session,
      attribution: parsed.data.attribution || {},
    });

    await scheduleReminders(
      registration,
      session,
      contact.emailMarketingConsent,
      contact.smsMarketingConsent,
    );

    try { await provisionZoomRegistration({ contact, registration, session }); }
    catch { console.warn("zoom_registration_pending", registration.id); }

    if (!duplicate || registration.confirmationEmailStatus === "failed" || registration.confirmationEmailStatus === "pending") {
      const emailResult = await syncRegistrationEmail({ contact, registration, session, token });
      await updateRegistration(registration.id, {
        confirmation_email_status: emailResult.ok ? (emailResult.skipped ? "pending" : "queued") : "failed",
      });
    }
    const crmResult = await syncRegistrationToCrm({ contact, registration, session });
    if (!crmResult.ok) console.warn("crm_sync_failed", registration.id, crmResult.provider);
    await recordEvent({
      eventName: "webinar_registration_completed",
      eventId: `reg_${registration.id}`,
      contactId: contact.id,
      webinarRegistrationId: registration.id,
      anonymousSessionId: parsed.data.attribution?.anonymousSessionId,
      metadata: { duplicate, sessionId: session.id },
    });

    await setRegistrationCookie(token);
    return NextResponse.json({
      ok: true,
      redirect: "/special-offer",
      session: {
        id: session.id,
        start: session.scheduledStartAt,
      },
    });
  } catch (error) {
    console.error("registration_failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Registration could not be saved. Please try again." }, { status: 500 });
  }
}
