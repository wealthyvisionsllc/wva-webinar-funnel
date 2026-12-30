import { getRegistrationToken } from "@/lib/auth/registration";
import { googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { getEntitlement, getPaidOrder, getRegistrationByToken } from "@/lib/db/repo";
import { toPublicSession } from "@/lib/webinar/schedule";
import { offer } from "@/config/app";
import { getPublishedContent } from "@/lib/content/published";

export async function GET() {
  const token = await getRegistrationToken();
  if (!token) return Response.json({ authenticated: false }, { status: 401 });
  const record = await getRegistrationByToken(token);
  if (!record) return Response.json({ authenticated: false }, { status: 401 });
  const [order, entitlement, content] = await Promise.all([
    getPaidOrder(record.contact.id),
    getEntitlement(record.contact.id),
    getPublishedContent(),
  ]);
  return Response.json({
    authenticated: true,
    firstName: record.contact.firstName,
    session: toPublicSession(record.session),
    confirmationEmailStatus: record.registration.confirmationEmailStatus,
    specialOfferStatus: record.registration.specialOfferStatus,
    purchased: Boolean(order && entitlement?.accessStatus === "active"),
    courseAccessUrl:
      entitlement?.accessStatus === "active"
        ? content.courseAccessUrl || process.env.COURSE_ACCESS_URL || offer.accessUrl
        : null,
    communityUrl: content.communityUrl,
    confirmationVideoUrl: content.confirmationVideoUrl,
    specialOfferVideoUrl: content.specialOfferVideoUrl,
    curriculum: content.curriculum,
    coursePriceMinor: content.coursePriceMinor,
    productName: offer.name,
    googleCalendarUrl: googleCalendarUrl(record.session),
    outlookCalendarUrl: outlookCalendarUrl(record.session),
  });
}
