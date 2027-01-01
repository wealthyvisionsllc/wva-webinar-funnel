# Email copy drafts for Abel's approval

These are drafts. Do not load them into an active ActiveCampaign automation or send them to real contacts until Abel approves.

Sender: Abel | Wealthy Visions `<abel@wealthyvisions.com>`
Audience: adults over 30, beginner and struggling experienced traders, Christian traders seeking a disciplined approach.
Voice: calm, direct, stewardship-minded. No income guarantees, no artificial scarcity, no implication that faith guarantees trading success.
Method name: ICE Method.

ActiveCampaign owns confirmation, reminders, nurture, and post-webinar follow-up. The webinar app writes the contact fields and eligibility tags only. Do not add a second sender.

## 1. Registration confirmation (ActiveCampaign WEB-0, inactive until approved)

Trigger: `webinar:registered` (127). List 10 membership is not the entry condition.

**Subject:** You're registered for Sunday's masterclass

Hey {{first_name}},

Your seat is saved for Day Trading for Faith-Driven Individuals.

Date: {{session_date}}
Time: {{session_time}}
Access: {{join_url}}

Come ready to work on structure, discipline, and a process you can repeat. No purchase is required to attend.

Add it to your calendar from the confirmation page, and join from the access link when we go live.

See you Sunday,
Abel

## 2. Pre-webinar educational nurture (ActiveCampaign, inactive until approved)

Entry: tagged `webinar:nurture` (148). Do not start this automation from list 10 subscription. Exclude Active Community Member (105).
Exit: webinar attended, unsubscribed, or tagged 105/118/133.
Do not send if the session starts in under 24 hours.

**Email A — subject:** What we will actually work on Sunday

Hey {{first_name}},

Sunday is not a highlight reel. We will walk through how I use the ICE Method: Identify the area that matters, Confirm a real shift, then Execute only if the risk is defined.

If you are newer, bring questions. If you have been trading for a while and still feel inconsistent, bring the places where your process breaks down.

Abel

**Email B — subject:** A quieter way to prepare for a live session

Hey {{first_name}},

Before Sunday, write down three things: the market you watch, the hours you can actually give, and the rule you break most often. That is enough preparation.

Faith can shape how you steward risk and responsibility. It does not remove the risk of loss.

Abel

## 3. 24-hour reminder (ActiveCampaign WEB-R24, inactive until approved)

**Subject:** Tomorrow at 8 PM ET: your masterclass seat

Hey {{first_name}},

This is a reminder that your live masterclass is tomorrow.

Date: {{session_date}}
Time: {{session_time}}
Access: {{join_url}}

Abel

## 4. 3-hour reminder (ActiveCampaign WEB-R3, inactive until approved)

**Subject:** Three hours until the masterclass

Hey {{first_name}},

We start in about three hours.

{{session_date}} at {{session_time}}
Access: {{join_url}}

Abel

## 5. 1-hour reminder (ActiveCampaign WEB-R1, inactive until approved)

**Subject:** One hour until we go live

Hey {{first_name}},

We start in about one hour.
Access: {{join_url}}

Abel

## 6. 15-minute reminder (ActiveCampaign WEB-R15, inactive until approved)

**Subject:** We start in 15 minutes

Hey {{first_name}},

The masterclass starts in about 15 minutes.
Access: {{join_url}}

Abel

## 7. Live-now notification (ActiveCampaign WEB-LIVE, inactive until approved)

**Subject:** We're live now

Hey {{first_name}},

The masterclass is live. Join when you are ready.
Access: {{join_url}}

Abel

## 8. No-show recovery (ActiveCampaign WEB-1, currently draft/inactive)

Trigger: `webinar:no-show` (131)
Existing draft automation 37. Keep inactive until Abel approves.

**Subject:** Sunday's masterclass replay, when it is ready

Hey {{first_name}},

I missed you live. When the replay is published, it will be here: {{replay_url}}

If the session raised a real question about your process, you can apply for a strategy call here: {{apply_url}}

Abel

## 9. Early-departure follow-up (ActiveCampaign WEB-2, draft automation 38)

Trigger: `webinar:left-before-offer` (132)

**Subject:** You left before the last part of the masterclass

Hey {{first_name}},

If you had to step away, the replay will cover the full session, including the mentorship conversation at the end. No pressure to apply.

Replay: {{replay_url}}

Abel

## 10. Offer-reached but did not apply (ActiveCampaign WEB-3, draft automation 39)

Trigger: `webinar:offer-reached` (129)
Exit: `funnel:app-started` (108)

**Subject:** If you want help applying the ICE Method

Hey {{first_name}},

You stayed through the mentorship conversation. If you want a structured next step, the application is here: {{apply_url}}

VIP Group Mentorship is six months at $2,499. Private coaching is $7,500. Neither is required. Trading still involves substantial risk of loss.

Abel

## 11. Replay follow-up (ActiveCampaign WEB-4, draft automation 40)

Trigger: `replay:link-clicked` (142). A click is not a confirmed watch.

**Subject:** After you open the replay

Hey {{first_name}},

If the replay helped you see the process more clearly, the application for a strategy call is here: {{apply_url}}

Abel

## 12. $27 Playbook buyer (ActiveCampaign WEB-27, inactive until approved)

Trigger: `purchase:ice-playbook` (149).

**Subject:** Your ICE Method Trading Playbook

Hey {{first_name}},

Thank you for picking up the ICE Method Trading Playbook. Your webinar seat is unchanged.

Playbook access: {{course_access_url}}

Work through the material at a pace that fits your responsibilities. The playbook is education, not a promise of trading results.

Abel

## Suppression and ownership

- Confirmation is transactional and still sends if marketing consent is off.
- Confirmation, reminders, live-now, and replay logistics are session emails. They do not require the educational-email checkbox. Unsubscribed contacts stay unsubscribed and do not receive reminder tags.
- Nurture and other educational sequences still require marketing consent.
- Contacts tagged Active Community Member (105) are excluded from marketing tags and sequences.
- ActiveCampaign is the only sender for confirmation, reminders, nurture, and post-webinar follow-up.
- Those automations stay inactive until Abel approves.
- List 10 membership is not registration and is not an automation trigger.
