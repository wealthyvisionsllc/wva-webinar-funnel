import { routes, type VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  framework: "nextjs",
  crons: [
    { path: "/api/cron/sessions", schedule: "0 12 * * *" },
  ],
  // Hobby Vercel allows one daily cron. Time-critical reminders use /api/cron/communications
  // from an external 5-minute scheduler, or a Pro plan cron after Abel approves.
  headers: [
    routes.cacheControl("/images/(.*)", { public: true, maxAge: "1 week" }),
  ],
};
