import { getRegistrationToken } from "@/lib/auth/registration";
import { createPendingOrder, getPaidOrder, getRegistrationByToken, recordEvent, updateRegistration } from "@/lib/db/repo";
import { checkoutAvailability, createCheckoutUrl } from "@/lib/integrations/payments";

export async function POST() {
  const token = await getRegistrationToken();
  if (!token) return Response.json({ error: "Registration required." }, { status: 401 });
  const record = await getRegistrationByToken(token);
  if (!record) return Response.json({ error: "Registration required." }, { status: 401 });

  const paid = await getPaidOrder(record.contact.id);
  if (paid) {
    return Response.json({ ok: true, alreadyOwned: true, redirect: "/thank-you" });
  }

  const availability = checkoutAvailability();
  if (!availability.enabled) {
    return Response.json({ error: availability.reason, disabled: true }, { status: 409 });
  }

  const order = await createPendingOrder({
    contactId: record.contact.id,
    registrationId: record.registration.id,
  });
  const checkoutUrl = await createCheckoutUrl({
    orderId: order.id,
    contactId: record.contact.id,
    email: record.contact.email,
    firstName: record.contact.firstName,
    phone: record.contact.phone,
  });
  if (!checkoutUrl) {
    return Response.json({ error: "Checkout is not configured.", disabled: true }, { status: 409 });
  }

  await updateRegistration(record.registration.id, { special_offer_status: "checkout_started" });
  await recordEvent({
    eventName: "checkout_initiated",
    eventId: `checkout_${order.id}`,
    contactId: record.contact.id,
    webinarRegistrationId: record.registration.id,
  });

  return Response.json({ ok: true, checkoutUrl });
}
