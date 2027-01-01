# ActiveCampaign automation map

ActiveCampaign is the only email sender. The webinar app writes contacts, list membership, fields, and tags. It does not send email.

All automations below must stay **inactive/draft** until Abel approves. Existing WEB-1 through WEB-4 drafts (automations 37–40) stay inactive.

## List 10 is not webinar registration

`WVA Webinar Funnel` is ActiveCampaign list ID **10**. Set `ACTIVECAMPAIGN_LIST_ID=10`.

Abel renamed an old list to this name. The list still has stringid `wva14-dayexperience` and about 201 active subscribers from the former 14-day experience. Those people never registered for a webinar.

Do not treat list membership or list size as registration:

- Automation triggers stay tag-based (`webinar:registered` and the other eligibility tags). Do not use “subscribes to list”.
- Registration and reporting counts come from Supabase `webinar_registrations` seats, or from the `webinar:registered` tag. Never from list 10 subscriber count.
- The app may subscribe a real registrant to list 10 for delivery, unless that contact is unsubscribed. Subscribing does not apply webinar tags and does not create a seat.
- Do not broadcast these automation emails to list 10. A list send would reach the legacy 14-day subscribers.

Verified December 29, 2026: automations 37–40 and 50–57 are drafts (`status` 0), entered 0, and each starts on a tag. Their email steps already include list 10. They also still include lists 3, 5, 7, and 8 from ActiveCampaign’s default audience. Leave those drafts inactive. Do not send them as campaigns.

## Fields created for this funnel

| ID | Title | Type | Use |
| --- | --- | --- | --- |
| 43 | webinar_session_datetime | datetime | Session start for wait-until-date |
| 44 | webinar_session_datetime_et | text | Email copy, Eastern Time |
| 45 | webinar_join_url | text | Personal Zoom join URL |
| 46 | webinar_calendar_url | text | Add-to-calendar link |
| 47 | webinar_remind_24h_at | datetime | 24-hour reminder time |
| 48 | webinar_remind_3h_at | datetime | 3-hour reminder time |
| 49 | webinar_remind_1h_at | datetime | 1-hour reminder time |
| 50 | webinar_remind_15m_at | datetime | 15-minute reminder time |
| 51 | webinar_live_at | datetime | Live-now time |
| 23 | webinar_session_id | text | Existing session ID |
| 26 | webinar_replay_url | text | Permanent replay URL |

## Tags created for reminder eligibility

| ID | Tag | Applied only when |
| --- | --- | --- |
| 143 | webinar:remind-24h | 24-hour send time is still in the future. Marketing consent is not required. Skip unsubscribed contacts. |
| 144 | webinar:remind-3h | 3-hour send time is still in the future. Marketing consent is not required. Skip unsubscribed contacts. |
| 145 | webinar:remind-1h | 1-hour send time is still in the future. Marketing consent is not required. Skip unsubscribed contacts. |
| 146 | webinar:remind-15m | 15-minute send time is still in the future. Marketing consent is not required. Skip unsubscribed contacts. |
| 147 | webinar:live-now | Session start is still in the future. Marketing consent is not required. Skip unsubscribed contacts. |
| 148 | webinar:nurture | Session is more than 24 hours away, consent is on, and contact is not tag 105/118/133 |
| 149 | purchase:ice-playbook | A paid ICE Method Trading Playbook purchase is confirmed |

Late registrations do not receive these eligibility tags, so they cannot enter a reminder whose time has passed.

## Session re-entry

On every registration, including a new Sunday:
1. Update the session fields first.
2. Remove tags 127 and 143–148.
3. Add `webinar:registered` (127) to re-enter confirmation.
4. Add only the reminder/nurture tags that are still eligible.

The outcome tags (128, 129, 131, 132, 142) are cleared when the contact's next session is classified, just before the new outcome is added. This lets someone who misses two webinars get the no-show emails both times.

Tag 151 `webinar:applied` is added when someone submits the application at `/apply` and is never cleared. The site ends that contact's runs in automations 38, 39 and 40, right away and again on every scheduled job (about hourly). If those automations are rebuilt, update `APPLY_FOLLOW_UPS` in `lib/integrations/activecampaign.ts`, and keep the first wait at 3 hours or more. The ActiveCampaign plan does not include the action that would do this inside an automation.

## Automations to keep inactive

| ID | Name | Trigger | Wait | Send | Exit / suppression |
| --- | --- | --- | --- | --- | --- |
| 50 | WVA — WEB-0: Registration Confirmation | tag 127 added, runs multiple | none | confirmation email | unsubscribe |
| 51 | WVA — WEB-R24: 24-hour reminder | tag 143 | wait until field 47 | 24-hour reminder | unsubscribe |
| 52 | WVA — WEB-R3: 3-hour reminder | tag 144 | wait until field 48 | 3-hour reminder | unsubscribe |
| 53 | WVA — WEB-R1: 1-hour reminder | tag 145 | wait until field 49 | 1-hour reminder | unsubscribe |
| 54 | WVA — WEB-R15: 15-minute reminder | tag 146 | wait until field 50 | 15-minute reminder | unsubscribe |
| 55 | WVA — WEB-LIVE: Live now | tag 147 | wait until field 51 | live-now email | unsubscribe |
| 56 | WVA — WEB-NURTURE: Pre-webinar nurture | tag 148 | 1 day between 2 emails | nurture emails | unsubscribe, attended, tag 105 |
| 37 | WVA — WEB-1: Registered, Did Not Attend | tag 131 | existing draft 37 | no-show emails | unsubscribe, attended |
| 38 | WVA — WEB-2: Left Before the Offer | tag 132 | existing draft 38 | follow-up | unsubscribe |
| 39 | WVA — WEB-3: Offer, Did Not Apply | tag 129 | existing draft 39 | follow-up | application started, unsubscribe |
| 40 | WVA — WEB-4: Replay Follow-Up | tag 142 | existing draft 40 | replay emails | unsubscribe |
| 57 | WVA — WEB-27: Playbook buyer | tag 149 `purchase:ice-playbook` | none | playbook access email | unsubscribe. Inactive. |

Tag 105 is suppressed for nurture and post-webinar sales sequences. Confirmation and reminders still go to a registered contact unless they unsubscribed. Reminder tags 143–147 do not depend on the educational-email checkbox.

## Reminder backfill, read only

`GET /api/admin/reminder-backfill` lists January 3, 2027, 8:00 PM ET registrations that are missing a still-future reminder tag. It does not add tags. `node scripts/list-missing-reminder-tags.mjs` does the same read and refuses to write. Do not run either against production until Abel approves a backfill.

## UI steps if a draft has to be rebuilt

The drafts above already exist and stay inactive. If one has to be rebuilt in the ActiveCampaign UI:

1. Automations → Create an automation → Start from scratch.
2. Name it exactly as in the table.
3. Trigger: Tag is added. Choose the tag in the table. Enable “Runs multiple times”. Do not use “Subscribes to a list”.
4. If the row has a wait, add Wait → Wait until a custom date field → choose the datetime field.
5. Add Send email. From: Abel | Wealthy Visions `<abel@wealthyvisions.com>`. Paste the matching copy from `docs/EMAIL_COPY_DRAFTS.md`. Use personalization `%WEBINAR_SESSION_DATETIME_ET%`, `%WEBINAR_JOIN_URL%`, `%WEBINAR_CALENDAR_URL%`, `%WEBINAR_REPLAY_URL%`. Associate the email with list 10 only if ActiveCampaign requires a list.
6. Save. Leave the automation **Inactive**.
7. Do not activate until Abel approves copy and go-live.
