import { offer, webinarDefaults } from "@/config/app";
import { landing, specialOffer } from "@/config/content";
import { getSetting } from "@/lib/db/repo";

export type PublishedContent = {
  webinarTitle: string;
  heroTitle: string;
  heroAccent: string;
  heroBody: string;
  heroCta: string;
  founderBiography: string;
  communityUrl: string;
  applyUrl: string;
  coursePriceMinor: number;
  checkoutUrl: string;
  courseAccessUrl: string;
  specialOfferVideoUrl: string;
  confirmationVideoUrl: string;
  attendeeResourcesEnabled: boolean;
  faqs: Array<[string, string]>;
  curriculum: string[];
};

export const defaultPublishedContent: PublishedContent = {
  webinarTitle: webinarDefaults.title,
  heroTitle: landing.hero.title,
  heroAccent: landing.hero.accent,
  heroBody: landing.hero.body,
  heroCta: landing.hero.cta,
  founderBiography: landing.founder.paragraphs.join("\n\n"),
  communityUrl: offer.communityUrl,
  applyUrl: offer.applyUrl,
  coursePriceMinor: offer.priceMinor,
  checkoutUrl: offer.checkoutUrl,
  courseAccessUrl: "",
  specialOfferVideoUrl: "",
  confirmationVideoUrl: "",
  attendeeResourcesEnabled: false,
  faqs: landing.faq.map(([question, answer]) => [question, answer]),
  curriculum: [...specialOffer.curriculum],
};

export async function getPublishedContent(): Promise<PublishedContent> {
  const stored = await getSetting<Partial<PublishedContent>>("published_content", {});
  return {
    ...defaultPublishedContent,
    ...stored,
    faqs: stored.faqs?.length ? stored.faqs : defaultPublishedContent.faqs,
    curriculum: stored.curriculum?.length ? stored.curriculum : defaultPublishedContent.curriculum,
  };
}
