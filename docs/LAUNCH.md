# WVA Webinar Funnel launch notes

Deadline: Sunday, January 3, 2027, 8:00 PM ET.
Production site: https://wva-webinar-funnel.vercel.app
This document does not authorize production deploys, env changes, or ActiveCampaign activation.

## Technical audit

Working:
- Landing page, registration modal, optional $49 offer, thank-you, live, and replay pages.
- Sunday 8 PM ET session generation. Production currently shows January 3, 2027 at 8:00 PM EST.
- Supabase is connected. Contacts, seats, reminder rows, and admin tables exist.
- Add-to-calendar links exist.

Broken, with verified causes:
- Confirmation email: production Vercel project `wva-webinar-funnel` has only Supabase/Postgres variables. `ALLOW_LIVE_EMAIL`, `ACTIVECAMPAIGN_*`, and any transactional sender are missing. The previous sender also never sent a message body; it only called ActiveCampaign `/contact/sync`.
- CRM sync: `CLOSE_API_KEY` is not on the webinar Vercel project. The previous Close adapter also created a new lead on every registration and never searched by email.
- Reminders: rows are queued in `scheduled_communications`, but no worker sent them. Hobby Vercel cron can run only once a day, which cannot deliver 3-hour, 1-hour, 15-minute, or live-now mail.
- Zoom: no meeting ID, registrant API, or webhook on the webinar project. Live join URL is empty.
- Whop: checkout and webhook secrets are missing. The previous webhook verifier did not match Whop's current signed-header format.
- Runtime logs: Hobby retains about 1 hour, and the last 50 minutes had no production traffic during this audit.

Missing:
- Dedicated ActiveCampaign list `WVA Webinar Funnel` (create permission was denied in this session).
- Zoom Server-to-Server scopes for registrant write, plus webhook events.
- `RESEND_API_KEY` or another transactional sender. ActiveCampaign is the marketing system, not a transactional API.
- Frequent reminder scheduler: Vercel Pro cron or an external 5-minute ping.
- Google Sheets write path from the app. The KPI workbook already has a Webinar Funnel tab with blank counts.

## Implementation in this branch

- Close upsert searches by email, then updates or creates one lead. Funnel Type is `Webby`.
- ActiveCampaign contact sync, webinar list subscribe when consented, tag `webinar:registered`, first/last touch fields, client-tag guard for 105/118/133.
- Zoom registrant create and personal join URL when credentials exist.
- Confirmation send through Resend when `ALLOW_LIVE_EMAIL=true`.
- Reminder worker at `/api/cron/communications`.
- Zoom webhook for join, leave, end, and recording completion. Attendance is classified after the meeting ends, using intervals so rejoins count.
- Replay page can show a published Zoom share link and keeps the previous replay until a new one is published.
- Application CTA points at the existing VSL apply page with webinar UTMs.
- $49 checkout URL documented as `https://whop.com/checkout/plan_wU5NwPrT8v8MU`.

## Required credentials and decisions

Add these to Vercel project `wva-webinar-funnel` for Preview first. Do not copy secrets into chat.

| Name | Why |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Confirmation links |
| `APP_SECRET`, `ADMIN_PASSWORD`, `CRON_SECRET` | Cookies, admin, cron auth |
| `CLOSE_API_KEY` | Same key as the VSL project |
| `ACTIVECAMPAIGN_URL`, `ACTIVECAMPAIGN_API_KEY` | Same as VSL |
| `ACTIVECAMPAIGN_LIST_ID` | New webinar list ID after Abel creates `WVA Webinar Funnel` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional confirmation and reminders |
| `ALLOW_LIVE_EMAIL=true` | Only after Abel approves sending |
| `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET` | Same S2S app as VSL, plus registrant scopes |
| `ZOOM_MEETING_ID` | Recurring Sunday meeting |
| `ZOOM_WEBHOOK_SECRET_TOKEN` | Webinar project webhook |
| `WEBINAR_OFFER_AT_MINUTES` | Minute the mentorship offer starts |
| `WHOP_CHECKOUT_URL`, `WHOP_WEBHOOK_SECRET`, `COURSE_ACCESS_URL` | $49 offer |
| `ALLOW_LIVE_PAYMENTS=true` | Only after Abel approves checkout |

Decisions:
1. Create ActiveCampaign list `WVA Webinar Funnel` and share the numeric ID.
2. Keep reminder sending in this app, not in ActiveCampaign.
3. Upgrade Vercel to Pro, or authorize an external 5-minute scheduler for `/api/cron/communications`.
4. Confirm Zoom meeting ID, registration required, and cloud recording.
5. Approve email copy in `docs/EMAIL_COPY_DRAFTS.md`.
6. Approve production deploy and live sending separately.

## Automation map

| Step | Owner | Status |
| --- | --- | --- |
| Save contact and seat | Supabase | Working |
| Confirmation email | App + Resend | Built; needs sender key and approval |
| 24h / 3h / 1h / 15m / live-now | App queue | Built; needs frequent scheduler |
| Pre-webinar nurture | ActiveCampaign | Copy drafted; do not activate |
| No-show | AC WEB-1 automation 37 | Draft, inactive |
| Left before offer | AC WEB-2 automation 38 | Draft, inactive |
| Offer, did not apply | AC WEB-3 automation 39 | Draft, inactive |
| Replay follow-up | AC WEB-4 automation 40 | Draft, inactive |
| Application / Calendly / sales / onboarding | Existing VSL funnel | Reuse `go.wealthyvisions.com` |
| Close lead | Close, email identity | Built |

## Production deployment plan

1. Review this PR. Do not merge until Abel approves.
2. Apply `supabase/migrations/002_integrations.sql` on the webinar Supabase project.
3. Add Preview env vars. Keep `ALLOW_LIVE_EMAIL` and `ALLOW_LIVE_PAYMENTS` false.
4. Deploy Preview. Register only test aliases of `wealthwithabel@gmail.com` or `wealthyvisionsllc@gmail.com`.
5. After approval, add Production env vars, merge, and enable live email.
6. Point Zoom and Whop webhooks at the production webinar URLs only after approval.
7. Start the 5-minute communications scheduler.

## Rollback plan

1. Revert the Vercel production deployment to `dpl_6qAtMpaypczZjNtmFCpDgCzHoryi` if the new release fails.
2. Set `ALLOW_LIVE_EMAIL=false` to stop sends without taking registration down.
3. Pause the external communications scheduler.
4. Leave ActiveCampaign automations inactive.
5. Migration 002 is additive. Rollback of code does not require dropping the new columns.

## Sunday monitoring checklist

- 12:00 PM ET: confirm session `masterclass-2027-01-03` is registration_open or live at the right time.
- Confirm `/api/webinar/upcoming` shows Sunday, January 3, 2027 at 8:00 PM EST.
- Spot-check a test registration: Supabase seat, Close lead, AC contact, Zoom registrant, confirmation email.
- 7:00 PM ET: 1-hour reminder worker ran.
- 7:45 PM ET: 15-minute reminder worker ran.
- 8:00 PM ET: live-now mail and `/live` join button.
- During session: Zoom join/leave webhooks arriving.
- After session: attendance classified, replay staged but not published until Abel approves.
- Watch Resend, Close, Zoom, and Supabase errors. Do not send recovery mail until automations are approved.
