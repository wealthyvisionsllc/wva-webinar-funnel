import { after, NextResponse } from "next/server";
import { setRegistrationCookie } from "@/lib/auth/registration";
import {
  countRegistrations,
  getAssignableSession,
  hitRateLimit,
  recordEvent,
  registerForSession,
  scheduleReminders,
  upsertContact,
} from "@/lib/db/repo";
import { isAllowedRequestOrigin } from "@/lib/env";
import { sendRegistrationAlert } from "@/lib/notify/registration";
import { completeRegistrationSideEffects } from "@/lib/registration/complete";
import { normalizePhone, registrationSchema } from "@/lib/validation";
import { isRegistrationOpen } from "@/lib/webinar/schedule";

function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function POST(request: Request) {
  try {
    if (!isAllowedRequestOrigin(request.headers.get("origin"), request.url)) {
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

    const { registration, duplicate } = await registerForSession({
      contact,
      session,
      attribution: parsed.data.attribution || {},
    });

    await scheduleReminders(registration, session, contact.smsMarketingConsent);

    // Zoom, ActiveCampaign and Close take dozens of calls. The seat is already
    // saved, so run them once the visitor has their response.
    after(() =>
      completeRegistrationSideEffects({ contact, registration, session, duplicate }).catch((error) => {
        console.error("registration_side_effects_failed", error instanceof Error ? error.message : "unknown");
      }),
    );
    // Tell the team about a new seat. Signing up twice does not alert twice.
    if (!duplicate) {
      after(async () =>
        sendRegistrationAlert({
          firstName: contact.firstName,
          email: contact.email,
          sessionStartIso: session.scheduledStartAt,
          source: registration.utmSource,
          campaign: registration.utmCampaign,
          total: await countRegistrations(session.id).catch(() => null),
        }),
      );
    }
    await recordEvent({
      eventName: "webinar_registration_completed",
      eventId: `reg_${registration.id}`,
      contactId: contact.id,
      webinarRegistrationId: registration.id,
      anonymousSessionId: parsed.data.attribution?.anonymousSessionId,
      metadata: { duplicate, sessionId: session.id },
    });

    await setRegistrationCookie(registration.id);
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
