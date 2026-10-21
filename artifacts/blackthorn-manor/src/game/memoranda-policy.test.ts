import assert from "node:assert/strict";
import test from "node:test";
import { isRetiredMemorandaEntry, RETIRED_MEMORANDA_CLUES, RETIRED_MEMORANDA_TITLES } from "./memoranda-policy";

test("the agreed note-only Memoranda retirements are filtered by title", () => {
  assert.equal(RETIRED_MEMORANDA_TITLES.size, 21);
  for (const title of RETIRED_MEMORANDA_TITLES) {
    assert.equal(isRetiredMemorandaEntry({ title }), true, title);
  }
  assert.equal(isRetiredMemorandaEntry({ title: "Family Ledger" }), false);
  assert.equal(isRetiredMemorandaEntry({ title: "Adrian Blackthorn's Journal" }), false);
});

test("Red Bottle and Narrow Way remain clue state but are hidden from Memoranda", () => {
  assert.deepEqual([...RETIRED_MEMORANDA_CLUES].sort(), ["narrow-way", "red-bottle"]);
  for (const clueId of RETIRED_MEMORANDA_CLUES) {
    assert.equal(isRetiredMemorandaEntry({ title: clueId, clueId }), true, clueId);
  }
});
