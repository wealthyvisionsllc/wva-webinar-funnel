# WVA Webinar Funnel launch notes

Deadline: Sunday, January 3, 2027, 8:00 PM ET.
Production site: https://live.wealthyvisions.com
This document does not authorize production deploys, env changes, or ActiveCampaign activation.

## Sender model

The app is the data source. ActiveCampaign is the only sender for confirmation, reminders, nurture, and post-webinar follow-up. The Supabase `scheduled_communications` table is an audit log only. `/api/cron/communications` does not send mail.

## What this branch does on registration

1. Save the contact and seat in Supabase.
2. Register the attendee with Zoom when credentials exist and store the personal join URL.
3. Upsert the ActiveCampaign contact, subscribe them to list 10 `WVA Webinar Funnel` unless unsubscribed, write session fields, and apply eligibility tags. List membership is not a registration.
4. Upsert the Close lead by email.
5. Hand confirmation and eligible reminders to ActiveCampaign by tag. The app does not send those emails.

## Required credentials

Abel is copying VSL Close, ActiveCampaign, and Zoom values to Preview. Do not change Production env from this branch.

Preview already has `ACTIVECAMPAIGN_LIST_ID=10` for `WVA Webinar Funnel`. That list is a renamed 14-day experience list with about 201 legacy subscribers. Count registrations from Supabase seats or the `webinar:registered` tag, never from list size. See `docs/AC_AUTOMATIONS.md`.

Preview already has `ZOOM_MEETING_ID=85831602243` and `WEBINAR_OFFER_AT_MINUTES=75`. Zoom ownership, VSL keep/retire notes, and plan requirements are in `docs/ZOOM.md`.

Still needed:
- `CRON_SECRET`, `APP_SECRET`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_SITE_URL`
- `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `ZOOM_WEBHOOK_SECRET_TOKEN`
- `WEBINAR_REGISTRATION_URL`, `WEBINAR_REPLAY_URL`
- `WHOP_CHECKOUT_URL`, `WHOP_WEBHOOK_SECRET`
- `COURSE_ACCESS_URL` is optional. If it is empty, buyer access defaults to `https://whop.com/wealthy-visions-trading/ice-method-trading-playbook/`.
- GitHub Actions secret `CRON_SECRET` and variable `WEBINAR_JOBS_URL` after go-live approval
- `WEBINAR_JOBS_ENABLED=true` only after go-live approval

`RESEND_API_KEY` and `EMAIL_FROM` are not required.

## Stored title and headline

Existing Supabase rows can still say `The Trading Independence Masterclass`, and `published_content` can still hold the old hero `A Structured Approach to Day Trading` / `for Adults With Real Responsibilities.` The app replaces those stale values when it reads them. `supabase/migrations/003_webinar_title_and_headline.sql` updates the stored rows. Do not run that migration against production until Abel approves. Preview may share the production database.

## GitHub Actions jobs

`.github/workflows/webinar-jobs.yml` is manual-only and no-ops unless `WEBINAR_JOBS_URL` is set. The job endpoint also no-ops unless `WEBINAR_JOBS_ENABLED=true`.

After approval:
1. Set Vercel `WEBINAR_JOBS_ENABLED=true` on the approved environment.
2. Add GitHub secret `CRON_SECRET`.
3. Add GitHub variable `WEBINAR_JOBS_URL` pointing at `/api/cron/jobs`.
4. Uncomment the `schedule` block in the workflow.

The job generates sessions, classifies completed-session attendance, and publishes completed Zoom recordings. It does not send email.

## Production deployment plan

1. Review PR #1. Do not merge until Abel approves.
2. Apply `supabase/migrations/002_integrations.sql`.
3. Keep Preview jobs disabled and automations inactive.
4. Test only with plus-aliases of `wealthwithabel@gmail.com` or `wealthyvisionsllc@gmail.com`.
5. After approval, merge, set Production env, activate approved automations, then enable the GitHub Actions schedule.

## Rollback plan

1. Revert production to `dpl_6qAtMpaypczZjNtmFCpDgCzHoryi` if needed.
2. Leave ActiveCampaign automations inactive to stop sends.
3. Set `WEBINAR_JOBS_ENABLED=false` and disable the workflow schedule.
4. Migration 002 and the new AC fields/tags are additive.

## Sunday monitoring checklist

- Confirm the January 3, 2027 8:00 PM EST session is open.
- Spot-check a test registration: Supabase seat, Close lead, AC fields/tags, Zoom registrant.
- Count registrations from Supabase seats or tag `webinar:registered`. Do not use list 10 subscriber count.
- Confirm ActiveCampaign, not the app, sent confirmation.
- Confirm late test registration did not receive a past reminder tag.
- 7:00 / 7:45 / 8:00 PM ET: AC reminder and live-now automations, if approved and active.
- After the session: the job classifies attendance and publishes the Zoom recording at `/replay` once Zoom finishes it. Confirm it plays. To take it down, untick "Show replay" in `/admin/sessions`; it stays down.
