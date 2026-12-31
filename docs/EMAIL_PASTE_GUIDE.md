# Finish the webinar emails by hand

ActiveCampaign is out of AI credits (0 of 10), so these need pasting. Copy comes from `EMAIL_COPY_V2.md`; the # is the email's number there.

For every email: open the link, delete the old headings, text and images, paste the new copy, check the button's link, then save.
Join button link: `%WEBINAR_JOIN_URL%`. Calendar button link: `%WEBINAR_CALENDAR_URL%`.

## A. Needed for webinar night

| Order | Email | Copy | What's wrong now | Open |
|---|---|---|---|---|
| 1 | Confirmation | #1 | Still the old body, but the preview promises "one small assignment". Subject and preview are done | https://wealthyvisionsllc.activehosted.com/campaign/288/designer |
| 2 | 15-minute reminder | #7 | Old version restored, join button works. Body wrongly says "Webinar starts now". Subject and preview are done | https://wealthyvisionsllc.activehosted.com/campaign/292/designer |
| 3 | We're live | #9 | Old body and photos. Subject and preview are done | https://wealthyvisionsllc.activehosted.com/campaign/293/designer |
| 4 | 1-hour reminder | #6 | Button works. Missing "Protect this one. You signed up for a reason.", the written link, and "Abel". Subject and preview are done | https://wealthyvisionsllc.activehosted.com/campaign/291/designer |
| 5 | 24-hour reminder | #4 | Missing the three bullets, the "Tell your family" lines, the written link and "Abel". Button says "Join now" | https://wealthyvisionsllc.activehosted.com/campaign/289/designer |
| - | 3-hour reminder | #5 | Done. Nothing to do | |

## B. Fix the 24-hour reminder's timing

1. Go to the contact custom fields. There are two named `webinar_remind_24h_at`.
2. Delete the one with the tag `%WEBINARREMIND24HAT%` (type: text). It was created today by mistake.
3. Keep the one with the tag `%WEBINAR_REMIND_24H_AT%` (type: date and time).
4. Open https://wealthyvisionsllc.activehosted.com/app/builder/51 and click the wait step.
5. Set it to wait until `webinar_remind_24h_at` is on or before the current date and time, with no time limit. Save.
6. Leave the automation off until it has been checked.

## C. Add the two new emails

**5-minute warning:** open https://wealthyvisionsllc.activehosted.com/app/builder/54. After the 15-minute email, add a wait of 10 minutes, then a new email with copy #8.

**15 minutes after the start:** open https://wealthyvisionsllc.activehosted.com/app/builder/55. After the "We're live" email, add a wait of 15 minutes, then a new email with copy #10.

Both automations are on, so check each email before saving it.

## D. Before turning on nurture and the playbook email

| Email | Copy | What's wrong now | Open |
|---|---|---|---|
| Playbook | #11 | First line is new, the rest is the old "Basics course" text, and the button goes nowhere | https://wealthyvisionsllc.activehosted.com/campaign/296/designer |
| Nurture 1 | #2 | Old body, and the buttons go nowhere. Subject and preview are done | https://wealthyvisionsllc.activehosted.com/campaign/294/designer |
| Nurture 2 | #3 | Nearly done. Replace the first paragraph with "%FIRSTNAME%, grab something to write with. Three questions:" | https://wealthyvisionsllc.activehosted.com/campaign/295/designer |

The 14 after-webinar emails (#12 to #25) can wait until after these.
