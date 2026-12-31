import { z } from "zod";
import { applicationChoices, applicationSections, downsell, strategyCallUrl } from "@/config/application";
import { registrationSchema } from "@/lib/validation";

const choose = "Please choose an answer.";

export const applicationSchema = registrationSchema
  .pick({ firstName: true, email: true, phone: true, website: true, attribution: true })
  .extend({
    lastName: z.string().trim().min(1, "Please enter your last name.").max(80),
    experience: z.enum(applicationChoices.experience, { error: choose }),
    challenge: z.enum(applicationChoices.challenge, { error: choose }),
    commitment: z.enum(applicationChoices.commitment, { error: choose }),
    goals: z.enum(applicationChoices.goals, { error: choose }),
    time: z.enum(applicationChoices.time, { error: choose }),
    income: z.enum(applicationChoices.income, { error: choose }),
    investment: z.enum(applicationChoices.investment, { error: choose }),
    timeline: z.enum(applicationChoices.timeline, { error: choose }),
  });

export type ApplicationFields = z.input<typeof applicationSchema>;
export type Application = z.output<typeof applicationSchema>;

/**
 * The VSL funnel's rule. Not qualified when monthly income is under $2,000,
 * they cannot invest now, or they cannot start within 30 days.
 */
export function qualifies(input: Pick<Application, "income" | "investment" | "timeline">) {
  return (
    input.income !== "Under $2,000" &&
    input.investment !== "Not at this time" &&
    (input.timeline === "Immediately" || input.timeline === "Within the next 30 days")
  );
}

/** Calendly with their details filled in, or the downsell page. */
export function nextStepUrl(input: Application) {
  if (!qualifies(input)) return downsell.path;
  const url = new URL(strategyCallUrl);
  url.searchParams.set("name", `${input.firstName} ${input.lastName}`);
  url.searchParams.set("email", input.email);
  const { utmSource, utmMedium, utmCampaign, utmContent, utmTerm } = input.attribution;
  const utm = { utm_source: utmSource, utm_medium: utmMedium, utm_campaign: utmCampaign, utm_content: utmContent, utm_term: utmTerm };
  for (const [key, value] of Object.entries(utm)) if (value) url.searchParams.set(key, value);
  return url.toString();
}

/** Each question with its answer, for the admin list and the CRM note. */
export function applicationAnswers(input: Partial<Application>): [string, string][] {
  return applicationSections
    .flatMap((section) => section.questions)
    .flatMap(({ name, label }) => (input[name] ? [[label, input[name]] as [string, string]] : []));
}

export function applicationNote(input: Application) {
  return [
    `Mentorship application (webinar funnel): ${qualifies(input) ? "QUALIFIED" : "NOT QUALIFIED"}`,
    `Name: ${input.firstName} ${input.lastName}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone}`,
    ...applicationAnswers(input).map(([label, value]) => `${label} ${value}`),
  ].join("\n");
}
