import { z } from "zod";

const phonePattern = /^\+?[0-9().\-\s]{7,20}$/;

const emailConsentRequired = "Please tick the box to receive emails so we can send your join link and reminders.";

export const registrationSchema = z.object({
  firstName: z.string().trim().min(1, "Please enter your first name.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .min(1, "Please enter your phone number.")
    .refine((value) => phonePattern.test(value), "Please enter a valid phone number."),
  emailMarketingConsent: z
    .boolean({ error: emailConsentRequired })
    .refine((value) => value, emailConsentRequired),
  smsMarketingConsent: z.boolean().optional().default(false),
  website: z.string().optional().default(""),
  attribution: z
    .object({
      utmSource: z.string().max(120).optional(),
      utmMedium: z.string().max(120).optional(),
      utmCampaign: z.string().max(160).optional(),
      utmContent: z.string().max(160).optional(),
      utmTerm: z.string().max(160).optional(),
      landingPage: z.string().max(300).optional(),
      referrer: z.string().max(300).optional(),
      anonymousSessionId: z.string().max(80).optional(),
      clickIdentifiers: z.record(z.string(), z.string().max(200)).optional(),
    })
    .optional()
    .default({}),
});

export type RegistrationInput = z.input<typeof registrationSchema>;

export function normalizePhone(phone?: string) {
  if (!phone) return null;
  const trimmed = phone.trim();
  return trimmed || null;
}
