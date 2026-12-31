import { z } from "zod";
import { applicationChoices, applicationSections } from "@/config/application";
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

/** Each question with its answer, for the admin list and the CRM note. */
export function applicationAnswers(input: Partial<Application>): [string, string][] {
  return applicationSections
    .flatMap((section) => section.questions)
    .flatMap(({ name, label }) => (input[name] ? [[label, input[name]] as [string, string]] : []));
}

export function applicationNote(input: Application) {
  return [
    "Mentorship application (webinar funnel)",
    `Name: ${input.firstName} ${input.lastName}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone}`,
    ...applicationAnswers(input).map(([label, value]) => `${label} ${value}`),
  ].join("\n");
}
