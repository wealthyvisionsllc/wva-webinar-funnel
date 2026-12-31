import test from "node:test";
import assert from "node:assert/strict";
import { registrationHref, registrationAttribution } from "../lib/registration-attribution.ts";

test("landing CTA carries campaign parameters and ad click identifiers to registration", () => {
  const href = registrationHref("?utm_source=facebook&utm_medium=paid&utm_campaign=weekly+masterclass&fbclid=test-click&private=do-not-carry", "/");
  const url = new URL(href, "https://funnel.example");
  const data = registrationAttribution(url.search, url.pathname, "https://funnel.example/?private=hidden");
  assert.equal(data.utmSource, "facebook");
  assert.equal(data.utmMedium, "paid");
  assert.equal(data.utmCampaign, "weekly masterclass");
  assert.equal(data.landingPage, "/");
  assert.deepEqual(data.clickIdentifiers, { fbclid: "test-click" });
  assert.equal(data.referrer, "https://funnel.example/");
  assert.equal(url.searchParams.has("private"), false);
});

test("direct registration works; oversized tags are bounded and invalid landing path is ignored", () => {
  const data = registrationAttribution("?utm_source=" + "a".repeat(140) + "&landing_page=//external.example", "/register", "");
  assert.equal(data.utmSource.length, 120);
  assert.equal(data.landingPage, "/register");
  assert.equal(data.referrer, undefined);
});
