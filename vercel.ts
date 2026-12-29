import { routes, type VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  framework: "nextjs",
  crons: [
    { path: "/api/cron/sessions", schedule: "0 12 * * *" },
  ],
  // Hobby Vercel allows one daily cron. After go-live, GitHub Actions pings /api/cron/jobs every 5 minutes.
  // ActiveCampaign owns confirmation and reminder sending.
  headers: [
    routes.cacheControl("/images/(.*)", { public: true, maxAge: "1 week" }),
  ],
};
