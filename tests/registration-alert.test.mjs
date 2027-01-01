import test from "node:test";
import assert from "node:assert/strict";
import { alertChannel, alertText, sendRegistrationAlert } from "../lib/notify/registration.ts";

const alert = {
  firstName: "Sam",
  email: "sam@example.com",
  sessionStartIso: "2027-01-04T01:00:00.000Z",
  source: "instagram",
  campaign: "jan",
  total: 17,
};
const discord = "https://discord.com/api/webhooks/1/secret";

async function withFetch(url, handler, run) {
  const original = { fetch: globalThis.fetch, error: console.error, url: process.env.REGISTRATION_ALERT_WEBHOOK_URL };
  const logs = [];
  globalThis.fetch = handler;
  console.error = (...args) => logs.push(args.join(" "));
  if (url) process.env.REGISTRATION_ALERT_WEBHOOK_URL = url;
  else delete process.env.REGISTRATION_ALERT_WEBHOOK_URL;
  try {
    return { result: await run(), logs };
  } finally {
    globalThis.fetch = original.fetch;
    console.error = original.error;
    if (original.url === undefined) delete process.env.REGISTRATION_ALERT_WEBHOOK_URL;
    else process.env.REGISTRATION_ALERT_WEBHOOK_URL = original.url;
  }
}

test("alert says who registered, for when, from where and the running total", () => {
  const text = alertText(alert);
  assert.match(text, /New webinar registration: Sam/);
  assert.match(text, /Sunday, January 3/);
  assert.match(text, /8:00 PM ET/);
  assert.match(text, /instagram \/ jan/);
  assert.match(text, /session: 17/);
});

test("alert keeps visitor text plain", () => {
  const text = alertText({ ...alert, firstName: "<!channel> [win](https://x.test)\nEmail: fake" });
  assert.doesNotMatch(text, /[<>[\]()]/);
  assert.equal(text.split("\n").length, 5);
});

test("alerts only go to Discord or Slack webhooks", () => {
  assert.equal(alertChannel(discord), "discord");
  assert.equal(alertChannel("https://hooks.slack.com/services/a/b/c"), "slack");
  for (const url of ["http://discord.com/api/webhooks/1/x", "https://discord.com.evil.test/api/webhooks/1/x", "nope"]) {
    assert.equal(alertChannel(url), null);
  }
});

test("alert is sent to Discord with mentions off", async () => {
  let body;
  const { result } = await withFetch(discord, async (_url, init) => {
    body = JSON.parse(init.body);
    return new Response(null, { status: 204 });
  }, () => sendRegistrationAlert(alert));
  assert.equal(result.ok, true);
  assert.deepEqual(body.allowed_mentions, { parse: [] });
});

test("alert is skipped when not set up, and a failure never throws or logs the address", async () => {
  const off = await withFetch(null, () => assert.fail("must not send"), () => sendRegistrationAlert(alert));
  assert.equal(off.result.skipped, true);
  const broken = await withFetch(discord, async () => { throw new Error(`failed ${discord}`); }, () => sendRegistrationAlert(alert));
  assert.equal(broken.result.ok, false);
  assert.doesNotMatch(broken.logs.join(" "), /secret/);
});
