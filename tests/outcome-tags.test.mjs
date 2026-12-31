import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  },
});
process.env.ACTIVECAMPAIGN_URL = "https://example.test";
process.env.ACTIVECAMPAIGN_API_KEY = "test";
const { AC_TAGS, AC_TAG_IDS, OUTCOME_TAGS, REENTRY_TAGS, markApplied, recordWebinarContact } = await import("../lib/integrations/activecampaign.ts");

/** Stands in for ActiveCampaign. `started` lists tags that were newly added, which is what starts an automation. */
function fakeActiveCampaign(t, initial, known = true) {
  const tags = new Set(initial);
  const started = [];
  t.mock.method(globalThis, "fetch", async (url, init = {}) => {
    const path = new URL(url).pathname.replace("/api/3", "");
    if (path === "/contact/sync") return Response.json({ contact: { id: "7" } });
    if (path === "/contacts") return Response.json({ contacts: known ? [{ id: "7" }] : [] });
    if (path === "/contacts/7/contactTags") {
      return Response.json({ contactTags: [...tags].map((tag) => ({ id: `row-${tag}`, tag })) });
    }
    if (init.method === "DELETE") tags.delete(path.split("row-")[1]);
    else if (path === "/contactTags") {
      const { tag } = JSON.parse(init.body).contactTag;
      if (!tags.has(tag)) started.push(tag);
      tags.add(tag);
    }
    return Response.json({});
  });
  return { tags, started };
}

test("a second no-show starts the no-show emails again and keeps unrelated tags", async (t) => {
  const ac = fakeActiveCampaign(t, ["131", "142", "149"]);
  await recordWebinarContact({ email: "pat@example.com", subscribe: false, clearTags: OUTCOME_TAGS, tags: [AC_TAGS.webinarNoShow] });
  assert.deepEqual(ac.started, ["131"]);
  assert.deepEqual([...ac.tags].sort(), ["131", "149"]);
});

test("classifying the same session twice does not start the emails twice", async (t) => {
  const ac = fakeActiveCampaign(t, ["131"]);
  await recordWebinarContact({ email: "pat@example.com", subscribe: false, clearTags: [], tags: [AC_TAGS.webinarNoShow] });
  assert.deepEqual(ac.started, []);
});

test("applying tags the contact once, and later webinars never clear the tag", async (t) => {
  AC_TAG_IDS[AC_TAGS.webinarApplied] ||= "150";
  const id = AC_TAG_IDS[AC_TAGS.webinarApplied];
  const ac = fakeActiveCampaign(t, ["129"]);
  await markApplied("pat@example.com");
  await markApplied("pat@example.com");
  assert.deepEqual(ac.started, [id]);
  assert.ok(![...OUTCOME_TAGS, ...REENTRY_TAGS].includes(AC_TAGS.webinarApplied));
});

test("applying does not add someone new to ActiveCampaign", async (t) => {
  const ac = fakeActiveCampaign(t, [], false);
  assert.equal(await markApplied("new@example.com"), false);
  assert.deepEqual(ac.started, []);
});
