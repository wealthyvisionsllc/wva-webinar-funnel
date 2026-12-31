# Webinar email fixes

Every email stays in its inactive automation. Fix the drafts only. Do not switch an automation on until Abel approves the final emails.

Where: ActiveCampaign → Automations → open the automation → click the email step → edit the design. Save after each email.

Rules used here:

- Abel has been **trading since 2015** and **teaching since 2019**.
- Paste personalization tags such as `%WEBINAR_JOIN_URL%` exactly, percent signs included.
- To fix a button: click it, paste the value into its link field.
- "Delete a button" means remove the whole button block.
- Subjects and preheaders stay as they are unless a line below says otherwise.

## Part 1: needed before Sunday

### 1. Confirmation (WEB-0, automation 50)

- Button **Join now** → `%WEBINAR_JOIN_URL%`

### 2. 24-hour reminder (WEB-R24, automation 51)

- Button **Join now** → `%WEBINAR_JOIN_URL%`
- Replace the body text with:

> %FIRSTNAME%, your masterclass seat is confirmed for %WEBINAR_SESSION_DATETIME_ET%.
>
> This is live, structured teaching on market structure, liquidity, and the habits that get in the way of clean execution. Abel has been trading since 2015 and teaching since 2019.
>
> Bring a notebook and one honest question about your trading.
>
> Join here: %WEBINAR_JOIN_URL%

Why: the draft says "2015+ years of experience", prints the time zone twice, and has no written join link.

### 3. 3-hour reminder (WEB-R3, automation 52)

- Replace "Your session starts now." with **Your session starts in 3 hours.**
- Button **Join Now** (top) → `%WEBINAR_JOIN_URL%`
- Delete the buttons **Join Session**, **Get Access** and **I'm Ready**. In Outlook, they show leftover template code such as `{{BUTTON_TEXT_BODY1}}`.
- Replace the last paragraph with: **Your personal join link: %WEBINAR_JOIN_URL%**

### 4. 1-hour reminder (WEB-R1, automation 53)

- Button **Join now** (top) → `%WEBINAR_JOIN_URL%`
- Delete the buttons **Get in**, **Start now** and **Join link**.

### 5. 15-minute reminder (WEB-R15, automation 54)

- Replace "Webinar starts now" with **We start in 15 minutes**
- Button **Join Now** (top) → `%WEBINAR_JOIN_URL%`
- Delete the buttons **Join Session**, **Get Access** and **Start Now**.

### 6. Live now (WEB-LIVE, automation 55)

- Buttons **Join now** and **Get started** → `%WEBINAR_JOIN_URL%`
- Under "Join the webinar now", add: **Join here: %WEBINAR_JOIN_URL%**
- Replace "Learn from traders with experience since 2015." with **Learn from Abel, who has been trading since 2015 and teaching since 2019.**
- Replace "Eliminate blown accounts and strategy hopping through consistent structure." with **Replace strategy hopping with a consistent structure.** No one can promise that accounts will not be lost.

### 7. Nurture 1, "The trade you didn't need to take" (WEB-NURTURE, automation 56)

- Buttons **Join live** and **See you live** → `%WEBINAR_CALENDAR_URL%`
- Change both button labels to **Add to calendar**. The email goes out days before the session.

### 8. Nurture 2, "Be honest with yourself for a second" (WEB-NURTURE, automation 56)

- Buttons **Join live** and **Confirm attendance** → `%WEBINAR_CALENDAR_URL%`
- Change both button labels to **Add to calendar**.
- Delete the row at the bottom that contains **Link 1**, **Link 2** and **Link 3**. They are template placeholders.

### 9. Playbook buyer (WEB-27, automation 57)

- Button **Start Now** → `https://whop.com/wealthy-visions-trading/ice-method-trading-playbook/`
- Change the button label to **Open the playbook**
- Replace the body text with:

> %FIRSTNAME%, thank you for picking up the ICE Method Trading Playbook. Your access is ready.
>
> Open it here: https://whop.com/wealthy-visions-trading/ice-method-trading-playbook/
>
> Sign in to Whop with the same email you used at checkout. Your free webinar seat has not changed.
>
> Work through the playbook at a pace that fits your responsibilities. It is education, not a promise of trading results. Abel has been trading since 2015 and teaching since 2019, and your results still depend on your own decisions and risk.
>
> Questions? Reply to this email.

Why: the draft calls it the "Basics course", has no access link, and promises live education and community that the $27 playbook page does not list.

## Part 2: needed before the follow-ups go on, after the webinar

For each button, use the link already written in the same email.

| Automation | Email | Fix |
| --- | --- | --- |
| 37 | Couldn't make it? I got you. | **Watch replay** → the replay link in the email. Only switch this on once the replay is published. |
| 37 | "I'll watch it this weekend" | **Watch now** → the replay link in the email. Replace the `us05web.zoom.us/meeting/register/...` link with `https://wva-webinar-funnel.vercel.app/` |
| 37 | The one shift that changes how you trade | No change needed. |
| 37 | Last check-in on this week's replay | **Choose your path** → the apply link in the email. Replace the `us05web.zoom.us/meeting/register/...` link with `https://wva-webinar-funnel.vercel.app/`. Add blank lines between paragraphs, which run together in the text version. |
| 38 | Knowing what to do isn't enough | **Watch replay** → the replay link in the email. |
| 38 | Identify. Confirm. Execute. | The blocks are out of order. Correct order: greeting, the long "Identify. Confirm. Execute." text, "If you want to review the full breakdown...", the replay link, then Abel's sign-off. |
| 38 | What we covered at the end of the live session | No change needed. |
| 39 | All four emails | **Apply now** / **Submit application** → the apply link in the same email. "Teaching traders since 2019" is already correct. |
| 40 | What are you going to do with what you learned? | **Apply now** → the apply link in the email. |
| 40 | Understanding a concept vs. trading it live | **Apply now** → the apply link in the email. |
| 40 | Two ways to keep building from here | **Pick Your Lane** → the apply link in the email. |

The old Zoom registration links matter: anyone who signs up there skips this website, so they miss the reminders, Close, and tracking.

## Check before switching anything on

1. Preview each email as a real registered contact. Every button should open the right page.
2. Look at one email in Outlook if you can.
3. Turn on automation 50, register with a fresh email, and use the button in the email that arrives.
4. Anyone who registered before the automations went on has to be added by hand.
