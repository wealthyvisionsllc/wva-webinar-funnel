import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  },
});
const { applicationNote, applicationSchema } = await import("../lib/application/schema.ts");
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
