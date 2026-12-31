import { z } from "zod";
import { application } from "@/config/application";
import { registrationSchema } from "@/lib/validation";

const choose = "Please choose an answer.";
const answer = (message: string) => z.string().trim().min(1, message).max(1500, "Please keep this under 1,500 characters.");

export const applicationSchema = registrationSchema
  .pick({ firstName: true, email: true, phone: true, website: true, attribution: true })
  .extend({
    lastName: z.string().trim().min(1, "Please enter your last name.").max(80),
    experience: z.enum(application.experience, { error: choose }),
    challenge: answer("Please tell us where you are stuck."),
    goal: answer("Please tell us what you want to work toward."),
    weeklyTime: z.enum(application.weeklyTime, { error: choose }),
    timing: z.enum(application.timing, { error: choose }),
    callTimes: z.string().trim().max(200).optional().default(""),
  });

export type ApplicationFields = z.input<typeof applicationSchema>;
export type Application = z.output<typeof applicationSchema>;

/** The questions as people read them, for the admin list and the CRM note. */
export function applicationAnswers(input: Partial<Application>): [string, string][] {
  return (
    [
      ["Trading experience", input.experience],
      ["Where they are stuck", input.challenge],
      ["Goal for the next six months", input.goal],
      ["Time available each week", input.weeklyTime],
      ["When they want to start", input.timing],
      ["Best times for a call", input.callTimes],
    ] as [string, string | undefined][]
  ).filter((row): row is [string, string] => Boolean(row[1]));
}

export function applicationNote(input: Application) {
  return [
    "Mentorship application (webinar funnel)",
    `Name: ${input.firstName} ${input.lastName}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone}`,
    ...applicationAnswers(input).map(([label, value]) => `${label}: ${value}`),
  ].join("\n");
}
