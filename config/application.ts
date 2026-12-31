export const application = {
  eyebrow: "By application",
  title: "Apply for the Six-Month VIP Group Mentorship",
  lede: "Answer a few questions about your trading. If the mentorship looks like a fit, you can book your strategy call right away.",
  steps: [
    ["Apply", "A few short questions. No payment."],
    ["See your next step", "We don't accept everyone. Your answers decide what we suggest."],
    ["Book your call", "If it looks like a fit, choose a time that works for you. Ask anything."],
  ],
  submit: "Submit my application",
  contactNote: "By applying, you agree that we may email or call you about this application.",
  doneTitle: "Your application is in.",
  doneBody: "Thank you. Opening your next step...",
  doneLink: "Continue",
} as const;

/** Where a qualified applicant books. Shared with the VSL funnel. */
export const strategyCallUrl = "https://calendly.com/wealthyvisions/wva-trading-strategy-call";

export const downsell = {
  path: "/options",
  eyebrow: "Application received",
  title: "Thank you for applying.",
  lede: "Based on your answers, the mentorship isn't the right fit today. You can still keep learning with us. Pick the option that suits you now.",
  products: [
    {
      name: "Advanced Market Mastery Course",
      price: "$1,000",
      body: "Build your foundation first. Work through our advanced trading course on your own time.",
      cta: "Get the course",
      url: "https://whop.com/wealthy-visions-trading/advanced-market-mastery-course/",
    },
    {
      name: "Live Trade Room",
      price: "$50 per month",
      body: "Stay close to the markets and the community in our live trade room.",
      cta: "Join the trade room",
      // Hidden until a public checkout link is set. Whop does not list this product.
      url: "",
    },
  ],
  note: "Futures and Forex trading involve substantial risk of loss. Our programs are education, not a promise of results.",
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
