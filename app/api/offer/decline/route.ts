import { getCurrentRegistration } from "@/lib/auth/registration";
import { recordEvent, updateRegistration } from "@/lib/db/repo";

export async function POST() {
  const record = await getCurrentRegistration();
  if (!record) return Response.json({ error: "Registration required." }, { status: 401 });
  if (record.registration.specialOfferStatus === "purchased") {
    return Response.json({ ok: true, redirect: "/thank-you" });
  }
  await updateRegistration(record.registration.id, { special_offer_status: "declined" });
  const { recordWebinarContact } = await import("@/lib/integrations/activecampaign");
  await recordWebinarContact({
    email: record.contact.email,
    subscribe: false,
    tags: [],
    fields: { last_funnel: "webinar" },
  }).catch(() => undefined);
  await recordEvent({
    eventName: "special_offer_declined",
    eventId: `decline_${record.registration.id}`,
    contactId: record.contact.id,
    webinarRegistrationId: record.registration.id,
  });
  return Response.json({ ok: true, redirect: "/thank-you" });
}
