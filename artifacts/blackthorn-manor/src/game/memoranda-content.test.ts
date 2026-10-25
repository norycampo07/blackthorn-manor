import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTHORED_FAMILY_FRAGMENT_MEMORANDA,
  AUTHORED_INVESTIGATION_NOTES_BY_CLUE,
  getAuthoredFamilyFragmentMemoranda,
} from "./memoranda-content";
import { cluePresentationKind, isFamilyFragmentClue, isRetiredMemorandaEntry } from "./memoranda-policy";

test("the five authored Family Fragments keep their existing clue IDs", () => {
  const expected = {
    "chapel-burial": "Chapel Burial",
    "hidden-architecture": "Hidden Architecture",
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
    assert.equal(isFamilyFragmentClue(clueId), true, clueId);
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

test("unselected Family Fragments keep their existing Memoranda text", () => {
  assert.equal(getAuthoredFamilyFragmentMemoranda("music-box-tune"), undefined);
});
