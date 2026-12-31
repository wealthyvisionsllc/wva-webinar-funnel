# Outstanding production requirements

These items must be confirmed before launch. The application is functional in development without them.

- Official production domain: `https://live.wealthyvisions.com`
- Legal review of privacy, terms, and risk pages
- Verified $27 ICE Method Trading Playbook Whop checkout URL and product ID
- Whop webhook secret
- Course access / fulfillment URL. Code defaults buyer access to `https://whop.com/wealthy-visions-trading/ice-method-trading-playbook/` when `COURSE_ACCESS_URL` and the admin playbook access URL are empty.
- Apply `supabase/migrations/003_webinar_title_and_headline.sql` only after Abel approves. Do not run it against production from this branch.
- Webinar platform and per-session access configuration. See `docs/ZOOM.md` for meeting `85831602243`, the licensed-host requirement, and VSL Zoom keep/retire notes.
- Apply `supabase/migrations/002_integrations.sql` before deploying this code. Registration and the landing page fail without its columns. `npm run db:migrate` also runs 003, so run 002 by itself until 003 is approved
- ActiveCampaign API credentials, and activation of the approved automations. Until then no confirmation or reminder is delivered
- Canceling or moving a session in `/admin/sessions` does not reach ActiveCampaign. Pause or adjust its reminder automations by hand
- SMS provider credentials, if SMS reminders will be used
- Close CRM API key or replacement CRM webhook
- ActiveCampaign list ID 10 is `WVA Webinar Funnel`. Do not treat its ~201 legacy subscribers as webinar registrations. Automations 37–40 and 50–57 stay inactive until Abel approves.
- Admin password rotation
- Meta Pixel, Conversions API, GA4, and Google Ads IDs
- Founder welcome / special-offer / confirmation videos, if they will be used
- Course screenshots and verified curriculum
- Confirmation that published student story videos remain approved for this funnel
- Attendee resource files, if those bonuses are genuine
- Production enablement of `ALLOW_LIVE_PAYMENTS`
- Abel approval before activating ActiveCampaign automations or enabling webinar jobs

See `docs/LAUNCH.md` and `docs/AC_AUTOMATIONS.md` for the January 3, 2027 launch plan, ActiveCampaign map, and rollback steps.

Do not send real customer communications or activate live payments without explicit approval.
