import assert from "node:assert/strict";
import test from "node:test";
import { getAuthoredFamilyFragmentMemoranda, AUTHORED_FAMILY_FRAGMENT_MEMORANDA } from "./memoranda-content";
import { cluePresentationKind, isRetiredMemorandaEntry } from "./memoranda-policy";

test("the six approved Family Fragments have authored Memoranda text keyed by their existing clues", () => {
  const expected = {
    "chapel-burial": "Chapel Burial",
    "hidden-architecture": "Hidden Architecture",
    "crimson-eye-opened": "Crimson Eye Opened",
    "hidden-heir-page": "Hidden Heir Page",
    "first-heir-name": "First Heir Name",
    "blackthorn-portrait": "Blackthorn Portrait",
  };
  assert.deepEqual(Object.keys(AUTHORED_FAMILY_FRAGMENT_MEMORANDA).sort(), Object.keys(expected).sort());
  for (const [clueId, title] of Object.entries(expected)) {
    const entry = getAuthoredFamilyFragmentMemoranda(clueId);
    assert.equal(entry?.title, title);
    assert.ok(entry?.text.length, clueId);
    assert.equal(cluePresentationKind(clueId), "fragment", clueId);
    assert.equal(isRetiredMemorandaEntry({ title, clueId }), false, clueId);
  }
});

test("unselected Family Fragments keep their existing Memoranda text", () => {
  assert.equal(getAuthoredFamilyFragmentMemoranda("music-box-tune"), undefined);
});
