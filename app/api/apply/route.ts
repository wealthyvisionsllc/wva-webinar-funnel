import { after, NextResponse } from "next/server";
import { applicationSchema, nextStepUrl } from "@/lib/application/schema";
import { saveApplication, sendApplicationToCrm } from "@/lib/application/submit";
import { hitRateLimit } from "@/lib/db/repo";
import { isAllowedRequestOrigin } from "@/lib/env";
import { endApplicantFollowUps, markApplied } from "@/lib/integrations/activecampaign";

export async function POST(request: Request) {
  try {
    if (!isAllowedRequestOrigin(request.headers.get("origin"), request.url)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!(await hitRateLimit(`apply:${ip}`, 5, 10 * 60_000))) {
      return NextResponse.json({ error: "Please wait a few minutes before trying again." }, { status: 429 });
    }
    const parsed = applicationSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check the form and try again." },
        { status: 400 },
      );
    }
    if (parsed.data.website) {
      return NextResponse.json({ error: "Unable to send your application." }, { status: 400 });
    }

    const saved = await saveApplication(parsed.data);
    after(() =>
      sendApplicationToCrm(parsed.data, saved).catch((error) => {
        console.error("application_side_effects_failed", error instanceof Error ? error.message : "unknown");
      }),
    );
    after(() =>
      markApplied(parsed.data.email)
        .then((tagged) => (tagged ? endApplicantFollowUps() : undefined))
        .catch((error) => {
          console.error("application_follow_up_failed", error instanceof Error ? error.message : "unknown");
        }),
    );
    return NextResponse.json({ ok: true, next: nextStepUrl(parsed.data) });
  } catch (error) {
    console.error("application_failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Your application could not be saved. Please try again." }, { status: 500 });
  }
}
