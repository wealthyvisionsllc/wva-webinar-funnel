import { isAdminAuthenticated } from "@/lib/auth/admin";
import { defaultPublishedContent, type PublishedContent } from "@/lib/content/published";
import { setSetting } from "@/lib/db/repo";

function asString(value: unknown, fallback: string) {
  return typeof value === "string" ? value.trim() : fallback;
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Partial<PublishedContent>;
  const next: PublishedContent = {
    ...defaultPublishedContent,
    webinarTitle: asString(body.webinarTitle, defaultPublishedContent.webinarTitle),
    heroTitle: asString(body.heroTitle, defaultPublishedContent.heroTitle),
    heroAccent: asString(body.heroAccent, defaultPublishedContent.heroAccent),
    heroBody: asString(body.heroBody, defaultPublishedContent.heroBody),
    heroCta: asString(body.heroCta, defaultPublishedContent.heroCta),
    founderBiography: asString(body.founderBiography, defaultPublishedContent.founderBiography),
    communityUrl: asString(body.communityUrl, defaultPublishedContent.communityUrl),
    applyUrl: asString(body.applyUrl, defaultPublishedContent.applyUrl),
    coursePriceMinor: Number.isFinite(Number(body.coursePriceMinor))
      ? Math.max(0, Math.round(Number(body.coursePriceMinor)))
      : defaultPublishedContent.coursePriceMinor,
    checkoutUrl: asString(body.checkoutUrl, ""),
    courseAccessUrl: asString(body.courseAccessUrl, ""),
    specialOfferVideoUrl: asString(body.specialOfferVideoUrl, ""),
    confirmationVideoUrl: asString(body.confirmationVideoUrl, ""),
    attendeeResourcesEnabled: Boolean(body.attendeeResourcesEnabled),
    faqs: Array.isArray(body.faqs)
      ? body.faqs
          .filter((item) => Array.isArray(item) && item[0] && item[1])
          .map((item) => [String(item[0]), String(item[1])] as [string, string])
      : defaultPublishedContent.faqs,
    curriculum: Array.isArray(body.curriculum)
      ? body.curriculum.map((item) => String(item).trim()).filter(Boolean)
      : defaultPublishedContent.curriculum,
  };

  await setSetting("published_content", next);
  return Response.json({ ok: true, content: next });
}
