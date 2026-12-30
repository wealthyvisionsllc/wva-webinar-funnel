import { getCurrentRegistration } from "@/lib/auth/registration";
import { googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { getEntitlement, ownsPaidOrder } from "@/lib/db/repo";
import { toPublicSession } from "@/lib/webinar/schedule";
import { offer } from "@/config/app";
import { getPublishedContent } from "@/lib/content/published";

export async function GET() {
  const record = await getCurrentRegistration();
  if (!record) return Response.json({ authenticated: false }, { status: 401 });
  const [ownsOrder, entitlement, content] = await Promise.all([
    ownsPaidOrder(record.contact.id, record.orderIds),
    getEntitlement(record.contact.id),
    getPublishedContent(),
  ]);
  const purchased = ownsOrder && entitlement?.accessStatus === "active";
  return Response.json({
    authenticated: true,
    firstName: record.contact.firstName,
    session: toPublicSession(record.session),
    confirmationEmailStatus: record.registration.confirmationEmailStatus,
    purchased,
    courseAccessUrl: purchased ? content.courseAccessUrl || process.env.COURSE_ACCESS_URL || null : null,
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
