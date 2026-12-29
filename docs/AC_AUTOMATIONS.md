# ActiveCampaign automation map

ActiveCampaign is the only email sender. The webinar app writes contacts, list membership, fields, and tags. It does not send email.

All automations below must stay **inactive/draft** until Abel approves. Existing WEB-1 through WEB-4 drafts (automations 37–40) stay inactive.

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
| 143 | webinar:remind-24h | 24-hour send time is still in the future and marketing consent is on |
| 144 | webinar:remind-3h | 3-hour send time is still in the future and marketing consent is on |
| 145 | webinar:remind-1h | 1-hour send time is still in the future and marketing consent is on |
| 146 | webinar:remind-15m | 15-minute send time is still in the future and marketing consent is on |
| 147 | webinar:live-now | Session start is still in the future and marketing consent is on |
| 148 | webinar:nurture | Session is more than 24 hours away, consent is on, and contact is not tag 105/118/133 |

Late registrations do not receive these eligibility tags, so they cannot enter a reminder whose time has passed.

## Session re-entry

On every registration, including a new Sunday:
1. Update the session fields first.
2. Remove tags 127 and 143–148.
3. Add `webinar:registered` (127) to re-enter confirmation.
4. Add only the reminder/nurture tags that are still eligible.

## Automations to keep inactive

| Name | Trigger | Wait | Send | Exit / suppression |
| --- | --- | --- | --- | --- |
| WVA — WEB-0: Registration Confirmation | tag 127 added, runs multiple | none | confirmation email | unsubscribe |
| WVA — WEB-R24: 24-hour reminder | tag 143 | wait until field 47 | 24-hour reminder | unsubscribe |
| WVA — WEB-R3: 3-hour reminder | tag 144 | wait until field 48 | 3-hour reminder | unsubscribe |
| WVA — WEB-R1: 1-hour reminder | tag 145 | wait until field 49 | 1-hour reminder | unsubscribe |
| WVA — WEB-R15: 15-minute reminder | tag 146 | wait until field 50 | 15-minute reminder | unsubscribe |
| WVA — WEB-LIVE: Live now | tag 147 | wait until field 51 | live-now email | unsubscribe |
| WVA — WEB-NURTURE: Pre-webinar nurture | tag 148 | 1 day between 2 emails | nurture emails | unsubscribe, attended, tag 105 |
| WVA — WEB-1: Registered, Did Not Attend | tag 131 | existing draft 37 | no-show emails | unsubscribe, attended |
| WVA — WEB-2: Left Before the Offer | tag 132 | existing draft 38 | follow-up | unsubscribe |
| WVA — WEB-3: Offer, Did Not Apply | tag 129 | existing draft 39 | follow-up | application started, unsubscribe |
| WVA — WEB-4: Replay Follow-Up | tag 142 | existing draft 40 | replay emails | unsubscribe |
| WVA — WEB-49: $49 course buyer nurture | tag 134 | none | course access email | unsubscribe |

Tag 105 is suppressed for nurture and post-webinar sales sequences. Confirmation and reminders still go to a registered contact unless they unsubscribed.

## UI steps if the drafts are not in ActiveCampaign

Active Intelligence held the draft-automation requests for approval, so these automations may not exist yet. To build one in the ActiveCampaign UI:

1. Automations → Create an automation → Start from scratch.
2. Name it exactly as in the table.
3. Trigger: Tag is added. Choose the tag in the table. Enable “Runs multiple times”.
4. If the row has a wait, add Wait → Wait until a custom date field → choose the datetime field.
5. Add Send email. From: Abel | Wealthy Visions `<abel@wealthyvisions.com>`. Paste the matching copy from `docs/EMAIL_COPY_DRAFTS.md`. Use personalization `%WEBINAR_SESSION_DATETIME_ET%`, `%WEBINAR_JOIN_URL%`, `%WEBINAR_CALENDAR_URL%`, `%WEBINAR_REPLAY_URL%`.
6. Save. Leave the automation **Inactive**.
7. Do not activate until Abel approves copy and go-live.

List `WVA Webinar Funnel` still needs its numeric ID in `ACTIVECAMPAIGN_LIST_ID`.
