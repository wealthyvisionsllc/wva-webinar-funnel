# Wealthy Visions Academy — Evergreen Webinar Funnel

Production-ready evergreen webinar funnel for Wealthy Visions Academy. This is a standalone project and does not modify the existing VSL funnel at `go.wealthyvisions.com`.

Official production domain: `https://live.wealthyvisions.com`

## Funnel

1. Landing page registration
2. Optional $27 ICE Method Trading Playbook offer
3. Confirmation, calendar, and community invitation
4. Live Sunday masterclass
5. Replay and mentorship application follow-up

The free webinar seat is saved **before** the special offer is shown. Purchasing the playbook is never required to attend.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS
- Supabase Postgres with row-level security
- Zod + React Hook Form
- Vercel-compatible deployment and cron

## Local setup

```bash
npm install
copy .env.example .env.local
npm run db:migrate
npm run dev
```

Required local values after Marketplace provisioning:

- Supabase URL and keys
- `APP_SECRET`, `ADMIN_PASSWORD`, `CRON_SECRET`

Development defaults keep live payments and live email disabled.

## Database

Migrations live in `supabase/migrations`. Apply them with:

```bash
npm run db:migrate
```

Public users cannot read contacts, registrations, orders, or communications. Server routes use the service role key.

## Admin

Visit `/admin/login`. The password is `ADMIN_PASSWORD` in `.env.local`. Unauthenticated users are redirected away from `/admin`.

## Integrations

Adapters are included for:

- Close or a generic CRM webhook
- ActiveCampaign, which owns confirmation and reminder email. See `docs/AC_AUTOMATIONS.md`
- Whop checkout and signed webhooks. Subscribe the webhook to `payment.succeeded`, `membership.activated`, `refund.created` and `refund.updated`
- Configurable webinar access
- Meta Pixel and GA4 (page views and registrations), loaded when their IDs are set

If a provider is not configured, the app logs or disables the action instead of inventing a live connection.

## Scheduling

The masterclass defaults to every Sunday at 8:00 PM `America/New_York`. Sessions are generated automatically, stored in UTC, and displayed in Eastern Time. DST is handled with timezone-aware conversion.

Canceling or rescheduling a session in `/admin/sessions` is permanent until you restore or move it again.

A Vercel cron hits `/api/cron/sessions` once a day. Protect it with `CRON_SECRET`.

## Tests and build

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Deployment

1. Keep this as its own Vercel project.
2. Confirm environment variables.
3. Apply migrations.
4. Review legal pages.
5. Do not enable live payments or live email until configuration is verified.

## Content and admin exports

Administrators can update hero copy, FAQs, curriculum, community URL, and video URLs from `/admin/content`. Contacts and registrations support search, filters, and CSV export.

## Remaining production requirements

See `docs/OUTSTANDING.md` for remaining production requirements.
