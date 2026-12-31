import test from "node:test";
import assert from "node:assert/strict";
import { registrationSchema } from "../lib/validation.ts";

const base = { firstName: "Pat", email: "pat@example.com", phone: "555-123-4567" };

test("registration is rejected without email consent", () => {
  for (const extra of [{}, { emailMarketingConsent: false }]) {
    const result = registrationSchema.safeParse({ ...base, ...extra });
    assert.equal(result.success, false);
    assert.equal(result.error.issues.length, 1);
    assert.match(result.error.issues[0].message, /tick the box to receive emails/);
  }
});

test("registration is accepted with email consent and SMS stays optional", () => {
  const result = registrationSchema.safeParse({ ...base, emailMarketingConsent: true });
  assert.equal(result.success, true);
  assert.equal(result.data.smsMarketingConsent, false);
});
