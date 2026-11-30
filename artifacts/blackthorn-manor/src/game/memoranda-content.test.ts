import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTHORED_FAMILY_FRAGMENT_MEMORANDA,
  AUTHORED_INVESTIGATION_NOTES_BY_CLUE,
  getAuthoredFamilyFragmentMemoranda,
  getFamilyFragmentMemorandaId,
} from "./memoranda-content";
import { cluePresentationKind, isFamilyFragmentClue, isRetiredMemorandaEntry } from "./memoranda-policy";

test("authored Family Fragments keep stable clue IDs", () => {
  const expected = {
    "counting-child": "Counting Child",
    "chapel-burial": "Chapel Burial",
    "hidden-architecture": "Hidden Architecture",
    "hidden-heir-page": "Hidden Heir Page",
    "first-heir-name": "First Heir Name",
    "blackthorn-portrait": "Blackthorn Portrait",
    "blackthorn-fall": "Blackthorn's Fall",
    "keepers-records": "Keeper's Records",
    "those-who-came-before": "Those Who Came Before",
  };
  assert.deepEqual(Object.keys(AUTHORED_FAMILY_FRAGMENT_MEMORANDA).sort(), Object.keys(expected).sort());
  for (const [clueId, title] of Object.entries(expected)) {
    const entry = getAuthoredFamilyFragmentMemoranda(clueId);
    assert.equal(entry?.title, title);
    assert.ok(entry?.text.length, clueId);
    assert.equal(cluePresentationKind(clueId), "fragment", clueId);
    assert.equal(isRetiredMemorandaEntry({ title, clueId }), false, clueId);
    assert.equal(isFamilyFragmentClue(clueId), true, clueId);
  }
});

test("Counting Child Memoranda preserves the revised account as a Family Fragment", () => {
  const entry = getAuthoredFamilyFragmentMemoranda("counting-child");
  assert.equal(entry?.title, "Counting Child");
  assert.equal(entry?.text,
    "A child can be heard counting behind a small service door. The counting stops when the door is opened. Beyond it lies only brick. Moments later, the counting begins again from one.");
  assert.equal(cluePresentationKind("counting-child"), "fragment");
  assert.equal(isFamilyFragmentClue("counting-child"), true);
});

test("Family Fragment drawer IDs use saved journal keys so unread entries expand", () => {
  const entries = {
    "winding-passages-arches:passage-inscription": {
      title: "Passage Inscription",
      category: "Family Fragments",
      clueId: "passage-inscription",
    },
  };
  assert.equal(getFamilyFragmentMemorandaId("passage-inscription", entries), "winding-passages-arches:passage-inscription");
  assert.equal(getFamilyFragmentMemorandaId("blackthorn-fall", {}), "clue:blackthorn-fall");
  assert.equal(getFamilyFragmentMemorandaId("unlisted-family-fragment", {}), "clue:unlisted-family-fragment");
});

test("Original Manor Investigation Notes are authored and stay out of Family Fragments", () => {
  const expected = [
    "an-older-architecture", "defaced-figure", "stone-channels",
    "gathered-around-the-flame", "prayer-plaque", "forbidden-ritual",
  ];
  for (const clueId of expected) {
    const note = AUTHORED_INVESTIGATION_NOTES_BY_CLUE[clueId];
    assert.ok(note, clueId);
    assert.equal(note.entry.category, "Investigation Notes");
    assert.equal(note.entry.clueId, clueId);
    assert.equal(cluePresentationKind(clueId), "discovery");
    assert.equal(isFamilyFragmentClue(clueId), false);
  }
});

test("Crimson Eye Opened is an authored Investigation Note, not a Family Fragment", () => {
  const note = AUTHORED_INVESTIGATION_NOTES_BY_CLUE["crimson-eye-opened"];
  assert.equal(note.journalKey, "clue:crimson-eye-opened");
  assert.equal(note.entry.title, "Crimson Eye Opened");
  assert.equal(note.entry.category, "Investigation Notes");
  assert.match(note.entry.text, /a crimson eye appeared briefly within the stone/i);
  assert.equal(getAuthoredFamilyFragmentMemoranda("crimson-eye-opened"), undefined);
  assert.equal(cluePresentationKind("crimson-eye-opened"), "discovery");
  assert.equal(isFamilyFragmentClue("crimson-eye-opened"), false);
});

test("Returning Footprints and Hollow Library Wall are authored Investigation Notes", () => {
  const expected = {
    "returning-footprints": {
      title: "Returning Footprints",
      text: "Departing tracks end at the gate. The approaching ones are yours.",
    },
    "hollow-library-wall": {
      title: "Hollow Library Wall",
      text: "A narrow seam runs down the wall behind the atlas. A secret tunnel leads into the darkness beneath the Manor.",
    },
  };
  for (const [clueId, copy] of Object.entries(expected)) {
    const note = AUTHORED_INVESTIGATION_NOTES_BY_CLUE[clueId];
    assert.equal(note?.journalKey, `clue:${clueId}`);
    assert.equal(note?.entry.title, copy.title);
    assert.equal(note?.entry.text, copy.text);
    assert.equal(note?.entry.category, "Investigation Notes");
    assert.equal(note?.entry.clueId, clueId);
    assert.equal(cluePresentationKind(clueId), "discovery");
    assert.equal(isFamilyFragmentClue(clueId), false);
  }
});

test("unselected Family Fragments keep their existing Memoranda text", () => {
  assert.equal(getAuthoredFamilyFragmentMemoranda("music-box-tune"), undefined);
});
