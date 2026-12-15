import { test } from "node:test";
import assert from "node:assert/strict";
import { draftKey } from "../web/drafts.js";
import { scoreSnapshot } from "../web/model.js";

const form = {
  observed: "2026-12-15",
  scores: ["0", "", "79"],
  excluded: [false, true, false],
  notes: "Check tomorrow",
  base: null,
};
const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
};
let instance = 0;
const fresh = () => import("../web/drafts.js?test=" + ++instance);

test("disabled browser storage does not break language selection", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw Error("blocked");
      },
    });
    const language = await import("../web/i18n.js?blocked-storage");
    assert.equal(language.lang, "id");
    assert.doesNotThrow(() => language.setLang("en"));
    assert.equal(language.lang, "en");
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

test("drafts survive a page restart with dates, zero, N/A and notes intact", async () => {
  const store = storage();
  const key = draftKey("STAFF@test.com", "r", "p", "Harvest");
  const first = await fresh();
  assert.equal(first.writeDraft(key, form, store), true);
  const reloaded = await fresh();
  assert.deepEqual(reloaded.readDraft(key, store), form);
  for (const other of [
    draftKey("other@test.com", "r", "p", "Harvest"),
    draftKey("staff@test.com", "other", "p", "Harvest"),
    draftKey("staff@test.com", "r", "other", "Harvest"),
    draftKey("staff@test.com", "r", "p", "Baseline"),
    draftKey("staff@test.com", "r", "p", "Harvest", "assessment"),
  ]) {
    assert.equal(reloaded.readDraft(other, store), null);
  }
  assert.equal(reloaded.clearDraft(key, form, store), true);
  assert.equal((await fresh()).readDraft(key, store), null);
});

test("blocked storage retains an in-memory draft and reports the persistence failure", async () => {
  const drafts = await fresh();
  const blocked = {
    getItem() {
      throw Error("blocked");
    },
    setItem() {
      throw Error("full");
    },
  };
  assert.equal(drafts.writeDraft("blocked", form, blocked), false);
  assert.deepEqual(drafts.readDraft("blocked", blocked), form);
  const corrupt = { getItem: () => "{bad" };
  assert.equal(drafts.readDraft("corrupt", corrupt), null);
  assert.equal(drafts.readDraft("invalid", { getItem: () => '{"scores":[]}' }), null);
});

test("finishing an older request cannot clear a newer draft", async () => {
  const drafts = await fresh(),
    store = storage();
  drafts.writeDraft("race", form, store);
  const newer = { ...form, notes: "Newer edits" };
  drafts.writeDraft("race", newer, store);
  assert.equal(drafts.clearDraft("race", form, store), false);
  assert.deepEqual(drafts.readDraft("race", store), newer);
  assert.notEqual(
    scoreSnapshot({ observed: form.observed, scores: [1, 2, 3], notes: "old" }),
    scoreSnapshot({ observed: form.observed, scores: [1, 2, 3], notes: "new" }),
  );
});
