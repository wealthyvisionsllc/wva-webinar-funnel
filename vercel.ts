import { routes, type VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  framework: "nextjs",
  crons: [
    { path: "/api/cron/sessions", schedule: "0 12 * * *" },
  ],
  headers: [
    routes.cacheControl("/images/(.*)", { public: true, maxAge: "1 week" }),
  ],
};
