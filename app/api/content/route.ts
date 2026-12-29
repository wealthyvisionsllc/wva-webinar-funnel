import { getPublishedContent } from "@/lib/content/published";

export async function GET() {
  const content = await getPublishedContent();
  return Response.json({
    webinarTitle: content.webinarTitle,
    communityUrl: content.communityUrl,
    applyUrl: content.applyUrl,
    coursePriceMinor: content.coursePriceMinor,
    courseAccessUrl: content.courseAccessUrl,
    specialOfferVideoUrl: content.specialOfferVideoUrl,
    confirmationVideoUrl: content.confirmationVideoUrl,
    curriculum: content.curriculum,
    attendeeResourcesEnabled: content.attendeeResourcesEnabled,
  });
}
