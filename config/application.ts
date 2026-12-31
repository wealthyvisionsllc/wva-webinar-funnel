export const application = {
  eyebrow: "By application",
  title: "Apply for the Six-Month VIP Group Mentorship",
  lede: "Tell us where you are and what you want to work on. If it looks like a fit, we will contact you to set up a strategy call.",
  steps: [
    ["Apply", "A few short questions. No payment."],
    ["We review it", "We read your answers. We don't accept everyone."],
    ["We talk", "If it looks like a fit, we contact you to arrange a call. Ask anything."],
  ],
  submit: "Submit my application",
  contactNote: "By applying, you agree that we may email or call you about this application.",
  doneTitle: "Your application is in.",
  doneBody: "Thank you. We will read your answers and contact you by email or phone if it looks like a fit.",
} as const;

/** The same questions and choices as the VSL funnel's application, so answers can be compared. */
export const applicationChoices = {
  experience: ["Less than 6 months", "6 months - 1 year", "1 - 3 years", "3 - 5 years", "5+ years"],
  challenge: [
    "Lack of a proven strategy",
    "Emotional/psychological discipline",
    "Risk management",
    "Consistency in execution",
    "Not enough capital",
    "Time management",
    "Understanding market structure",
  ],
  commitment: ["Yes, I'm 100% committed", "I'm interested but still exploring", "I'm not sure yet"],
  goals: [
    "A structured trading process",
    "More consistent execution",
    "Better risk management",
    "Stronger discipline and psychology",
    "Accountability and coaching",
    "The ability to trade independently",
  ],
  time: ["Less than 1 hour", "1 - 2 hours", "2 - 4 hours", "4 - 6 hours", "Full-time (6+ hours)"],
  income: ["Under $2,000", "$2,000 - $5,000", "$5,000 - $10,000", "$10,000 - $20,000", "$20,000+"],
  investment: ["Yes, I'm ready to invest in my future", "I need to know more before committing", "Not at this time"],
  timeline: ["Immediately", "Within the next 30 days", "Later than 30 days", "I am just exploring"],
} as const;

export type ApplicationQuestion = keyof typeof applicationChoices;

export const applicationSections: {
  title: string;
  questions: { name: ApplicationQuestion; label: string; help?: string }[];
}[] = [
  {
    title: "Your trading experience",
    questions: [
      { name: "experience", label: "How long have you been trading?" },
      { name: "challenge", label: "What is your biggest challenge in trading right now?" },
    ],
  },
  {
    title: "Your commitment and goals",
    questions: [
      { name: "commitment", label: "Are you serious about becoming a profitable trader?" },
      { name: "goals", label: "What do you hope to gain from working with Abel and the Wealthy Visions team?" },
      { name: "time", label: "How much time per day can you dedicate to trading?" },
    ],
  },
  {
    title: "Investment readiness",
    questions: [
      {
        name: "income",
        label: "What is your current monthly income?",
        help: "We ask this to make sure you have trading capital, or can afford to pay for funded accounts.",
      },
      {
        name: "investment",
        label: "Are you ready and able to invest in yourself to become a profitable trader?",
        help: "Joining the Wealthy Visions Ecosystem requires an investment in yourself and your trading future.",
      },
      { name: "timeline", label: "When are you ready to start if this is a fit?" },
    ],
  },
];
