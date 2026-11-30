import assert from "node:assert/strict";
import test from "node:test";
import {
  cluePresentationKind,
  isFamilyFragmentClue,
  isRetiredMemorandaEntry,
  INVESTIGATION_NOTE_CLUES,
  RETIRED_MEMORANDA_CLUES,
  RETIRED_MEMORANDA_TITLES,
} from "./memoranda-policy";

test("the agreed note-only Memoranda retirements are filtered by title", () => {
  assert.equal(RETIRED_MEMORANDA_TITLES.size, 27);
  for (const title of RETIRED_MEMORANDA_TITLES) {
    assert.equal(isRetiredMemorandaEntry({ title }), true, title);
  }
  assert.equal(isRetiredMemorandaEntry({ title: "Family Ledger" }), false);
  assert.equal(isRetiredMemorandaEntry({ title: "Adrian Blackthorn's Journal" }), false);
});

test("Red Bottle, Narrow Way, and Tunnel Map are clue state but hidden from Memoranda", () => {
  assert.deepEqual([...RETIRED_MEMORANDA_CLUES].sort(), ["narrow-way", "red-bottle", "secret-tunnel", "tunnel-map"]);
  for (const clueId of RETIRED_MEMORANDA_CLUES) {
    assert.equal(isRetiredMemorandaEntry({ title: clueId, clueId }), true, clueId);
    assert.equal(cluePresentationKind(clueId), "discovery", clueId);
    assert.equal(isFamilyFragmentClue(clueId), false, clueId);
  }
  for (const clueId of ["blackthorn-portrait", "mirror-memory", "hidden-heir-page",
    "first-heir-name", "ritual-memory", "counting-child", "warm-cradle", "hidden-architecture",
    "music-box-tune", "chapel-burial"]) {
    assert.equal(cluePresentationKind(clueId), "fragment", clueId);
    assert.equal(isFamilyFragmentClue(clueId), true, clueId);
  }
  assert.deepEqual([...INVESTIGATION_NOTE_CLUES].sort(), [
    "an-older-architecture", "crimson-eye-opened", "defaced-figure", "deliberate-confusion", "effigy-inscription", "forbidden-ritual",
    "gathered-around-the-flame", "hollow-library-wall", "prayer-plaque", "returning-footprints", "stone-channels",
  ]);
  assert.equal(cluePresentationKind("crimson-eye-opened"), "discovery");
  assert.equal(isFamilyFragmentClue("crimson-eye-opened"), false);
  for (const clueId of ["returning-footprints", "hollow-library-wall"]) {
    assert.equal(cluePresentationKind(clueId), "discovery");
    assert.equal(isFamilyFragmentClue(clueId), false);
    assert.equal(isRetiredMemorandaEntry({ title: clueId, clueId }), false);
  }
});
