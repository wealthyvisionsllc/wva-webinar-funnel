import { getCurrentRegistration, setRegistrationCookie } from "@/lib/auth/registration";
import { createPendingOrder, getPaidOrder, ownsPaidOrder, recordEvent, updateRegistration } from "@/lib/db/repo";
import { checkoutAvailability, createCheckoutUrl } from "@/lib/integrations/payments";

export async function POST() {
  const record = await getCurrentRegistration();
  if (!record) return Response.json({ error: "Registration required." }, { status: 401 });

  const paid = await getPaidOrder(record.contact.id);
  if (paid) {
    if (!(await ownsPaidOrder(record.contact.id, record.orderIds))) {
      return Response.json(
        { error: "This email already has a playbook purchase. Open it from your Whop account." },
        { status: 409 },
      );
    }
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

  await setRegistrationCookie(record.registration.id, order.id);
  await updateRegistration(record.registration.id, { special_offer_status: "checkout_started" });
  await recordEvent({
    eventName: "checkout_initiated",
    eventId: `checkout_${order.id}`,
    contactId: record.contact.id,
    webinarRegistrationId: record.registration.id,
  });

  return Response.json({ ok: true, checkoutUrl });
}
