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
  courseAccessUrl: offer.accessUrl,
  specialOfferVideoUrl: "",
  confirmationVideoUrl: "",
  attendeeResourcesEnabled: false,
  faqs: landing.faq.map(([question, answer]) => [question, answer]),
  curriculum: [...specialOffer.curriculum],
};

const staleWebinarTitles = new Set(["The Trading Independence Masterclass", "Day Trading for Faith-Driven Individuals"]);
const staleHeroTitles = new Set([
  "A Structured Approach to Day Trading",
  "A Better Approach to Day Trading",
  "Learn A Better Approach to Day Trading",
  "There's a Better Way to Approach Day Trading",
  "You Know Your Trading Rules.",
]);
const staleHeroAccents = new Set([
  "for Adults With Real Responsibilities.",
  "for Adults With Real Responsibilities",
  "for Faith-Driven Individuals.",
  "for Faith-Driven Individuals",
  "So Why Do You Keep Breaking Them?",
]);
const staleHeroBodies = new Set([
  "Discover the three pillars of becoming a disciplined, independent trader and how to develop them through a structured, faith-centered approach — regardless of your current level of experience.",
  "A free live masterclass for traders with jobs, families and real responsibilities. See the three checks I use before entering any trade: Identify, Confirm, Execute.",
  "A free live masterclass for traders with jobs, families and real responsibilities. Learn the ICE Method: a three-step process for deciding when to enter and when to stay out.",
]);
// Saving any setting in the admin stores every field, so old FAQs can be saved without being edited.
const staleFaqAnswers = new Set([
  "Adults with real responsibilities, at any experience level, who want a structured path to independence.",
  "Traders with jobs, families and real responsibilities who want a clear process, especially if you know your rules and still break them.",
]);

function currentCopy(value: string | undefined, fallback: string, stale: Set<string>) {
  const text = value?.trim() || "";
  if (!text || stale.has(text)) return fallback;
  return text;
}

/** Links saved before this site had its own apply page pointed at the separate VSL funnel. */
function currentApplyUrl(value: string | undefined) {
  const text = value?.trim() || "";
  if (!text || /^https?:\/\/go\.wealthyvisions\.com\/apply\/?([?#]|$)/i.test(text)) return defaultPublishedContent.applyUrl;
  return text;
}

export async function getPublishedContent(): Promise<PublishedContent> {
  const stored = await getSetting<Partial<PublishedContent>>("published_content", {});
  return {
    ...defaultPublishedContent,
    ...stored,
    webinarTitle: currentCopy(stored.webinarTitle, defaultPublishedContent.webinarTitle, staleWebinarTitles),
    heroTitle: currentCopy(stored.heroTitle, defaultPublishedContent.heroTitle, staleHeroTitles),
    heroAccent: currentCopy(stored.heroAccent, defaultPublishedContent.heroAccent, staleHeroAccents),
    heroBody: currentCopy(stored.heroBody, defaultPublishedContent.heroBody, staleHeroBodies),
    applyUrl: currentApplyUrl(stored.applyUrl),
    courseAccessUrl: stored.courseAccessUrl?.trim() || process.env.COURSE_ACCESS_URL || offer.accessUrl,
    faqs:
      stored.faqs?.length && !stored.faqs.some(([, answer]) => staleFaqAnswers.has(answer))
        ? stored.faqs
        : defaultPublishedContent.faqs,
    curriculum: stored.curriculum?.length ? stored.curriculum : defaultPublishedContent.curriculum,
  };
}
