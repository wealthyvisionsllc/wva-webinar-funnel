# Zoom ownership for the webinar funnel

The VSL funnel does not use Zoom. Zoom values currently saved on Vercel project `wva-vsl-funnel-ti26` were set up for this Sunday masterclass. This webinar app is the intended owner of registration, attendance, and recording staging.

This document does not authorize production env changes, webhook retargeting, or replay publication.

## What already exists in `wva-vsl-funnel`

The VSL repo still contains webinar Zoom code because that is where the credentials were first stored:

- Signed webhook: `/api/webhooks/zoom`
- Legacy generic webhook: `/api/webhooks/webinar`
- Public replay page on the VSL host: `https://go.wealthyvisions.com/replay`. The webinar funnel replay page is `https://live.wealthyvisions.com/replay`.
- Recording lookup and passcode handling in `lib/replay.ts`
- Attendance tagging from Zoom join, leave, and end events

The live replay page currently says the replay is not available yet.

## Keep until cutover

Keep these on the VSL project until Abel approves moving them:

- `https://go.wealthyvisions.com/replay` only while `WEBINAR_REPLAY_URL` still points there. After the webinar cutover, emails should use `https://live.wealthyvisions.com/replay`.
- The current Zoom webhook endpoint on `go.wealthyvisions.com`, until Zoom is pointed at `https://live.wealthyvisions.com/api/webhooks/zoom`.
- VSL Zoom, replay, and offer env vars, so the current webhook and replay page keep working.

Do not run both Zoom webhooks against the same meeting. Two handlers would write the same ActiveCampaign tags twice.

## Retire after the webinar project owns Zoom

After Preview and then Production on the webinar project have the Zoom credentials, and after Abel approves the webhook move:

- Retire VSL `/api/webhooks/zoom` and `/api/webhooks/webinar`.
- Retire VSL webinar attendance tagging. The webinar app writes those tags from Supabase seats and Zoom events.
- Keep VSL `/replay` only if emails still use `https://go.wealthyvisions.com/replay`. Otherwise redirect it and retire the VSL replay lookup.
- Remove webinar-only Zoom env vars from `wva-vsl-funnel-ti26` after the webinar project is confirmed working.

## What this webinar app reuses

- Meeting ID `85831602243`, with spaces stripped.
- Offer minute `75`.
- Latest completed cloud recording, skipping a newer recording that is still processing.
- Passcode appended to the Zoom share URL.
- Join matching by registrant ID when Zoom omits the participant email.
- Ignore events for any other meeting ID.
- Site registration remains the source of the seat. `meeting.registration_created` is acknowledged and does not create a second registration.

The webinar app still creates the Zoom registrant through the API so the confirmation can carry a personal join URL. The public Zoom registration page is not the funnel entry.

## Plan requirements

`us05web.zoom.us` is a Zoom cluster host. It does not prove the account is Basic.

The public registration page for meeting `85831602243` is live and titled `The Faith-Driven Trader Masterclass`. Zoom documents that a Basic host cannot enable meeting registration. A live registration page is evidence the host is licensed, but the account plan was not confirmed through the Zoom API in this pass: the webinar Preview project does not yet have the Zoom OAuth secrets, and the VSL sensitive values could not be read back.

Abel's Zoom plan must support:

- A licensed host, Pro or higher. Basic ends group meetings at 40 minutes. The offer is at minute 75, and this funnel schedules 90-minute sessions.
- Meeting registration, including API registrant creation. That requires a licensed host.
- Cloud recording. Basic allows local recording only. `recording.completed` and the replay lookup need cloud recording.
- Webhook events used here: `meeting.participant_joined`, `meeting.participant_left`, `meeting.ended`, and `recording.completed`. Registration events need Pro or higher. Cloud recording events need Pro or higher.

The Server-to-Server app also needs meeting read, registrant write, and cloud recording read scopes. The VSL notes described that app as recording lookup only.

## Preview env still missing on the webinar project

Preview currently has `ZOOM_MEETING_ID=85831602243` and `WEBINAR_OFFER_AT_MINUTES=75`.

Still needed on webinar Preview, copied from the VSL project and not printed here:

- `ZOOM_ACCOUNT_ID`
- `ZOOM_CLIENT_ID`
- `ZOOM_CLIENT_SECRET`
- `ZOOM_WEBHOOK_SECRET_TOKEN`
- `WEBINAR_REGISTRATION_URL`
- `WEBINAR_REPLAY_URL`

Do not point the Zoom webhook at Preview until Abel approves that test.
