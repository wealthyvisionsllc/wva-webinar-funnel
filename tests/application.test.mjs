import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  },
});
const { applicationNote, applicationSchema, nextStepUrl, qualifies } = await import("../lib/application/schema.ts");
const { applicationChoices } = await import("../config/application.ts");
const { offer } = await import("../config/app.ts");

const valid = {
  firstName: "Test",
  lastName: "Person",
  email: "test@example.test",
  phone: "555 010 0100",
  ...Object.fromEntries(Object.entries(applicationChoices).map(([name, choices]) => [name, choices[0]])),
};

test("a complete application is accepted and every answer reaches the CRM note", () => {
  const note = applicationNote(applicationSchema.parse(valid));
  for (const value of Object.values(valid)) assert.ok(note.includes(value), value);
});

test("required answers cannot be left out or replaced with other choices", () => {
  for (const key of Object.keys(valid)) {
    assert.equal(applicationSchema.safeParse({ ...valid, [key]: "" }).success, false, key);
  }
  assert.equal(applicationSchema.safeParse({ ...valid, timeline: "Never" }).success, false);
});

test("the apply link stays on this site", () => {
  assert.match(offer.applyUrl, /^\/apply\?/);
});

test("qualification follows the VSL rule for every income, investment and timing answer", () => {
  const { income, investment, timeline } = applicationChoices;
  for (const [i, a] of income.entries())
    for (const [j, b] of investment.entries())
      for (const [k, c] of timeline.entries())
        assert.equal(qualifies({ income: a, investment: b, timeline: c }), i > 0 && j < 2 && k < 2, `${a} / ${b} / ${c}`);
});

test("qualified applicants go to Calendly with their details, others to the downsell", () => {
  const base = applicationSchema.parse({ ...valid, income: "$5,000 - $10,000", attribution: { utmSource: "webinar" } });
  const url = new URL(nextStepUrl(base));
  assert.equal(url.host, "calendly.com");
  assert.equal(url.searchParams.get("email"), valid.email);
  assert.equal(url.searchParams.get("name"), "Test Person");
  assert.equal(url.searchParams.get("utm_source"), "webinar");
  assert.equal(nextStepUrl({ ...base, income: "Under $2,000" }), "/options");
});
