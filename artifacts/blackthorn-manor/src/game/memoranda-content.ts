export type AuthoredMemorandaEntry = {
  title: string;
  subtitle?: string;
  text: string;
};

export type AuthoredInvestigationNote = {
  journalKey: string;
  entry: {
    title: string;
    text: string;
    category: "Investigation Notes";
    clueId: string;
  };
};

/** Memoranda copy keyed by existing clue IDs; this does not affect discovery presentation. */
export const AUTHORED_FAMILY_FRAGMENT_MEMORANDA: Record<string, AuthoredMemorandaEntry> = {
  "chapel-burial": {
    title: "Chapel Burial",
    text: "A burial register preserved beneath the Chapel records several Blackthorn interments.\n\nSome entries appear incomplete, and at least one burial lists no recovered remains.",
  },
  "hidden-architecture": {
    title: "Hidden Architecture",
    text: "Annotated sketches from previous generations document architectural features that do not appear on any known estate plans.\n\nSeveral notes suggest portions of the Manor were constructed atop significantly older foundations.",
  },
  "hidden-heir-page": {
    title: "Hidden Heir Page",
    text: "A damaged genealogical page references a branch of the Blackthorn family absent from later records.\n\nThe circumstances surrounding its removal remain unclear.",
  },
  "first-heir-name": {
    title: "First Heir Name",
    text: "A surviving notation preserves a name missing from subsequent family histories.\n\nNo surviving document explains why later records omit the entry.",
  },
  "blackthorn-portrait": {
    title: "Blackthorn Portrait",
    text: "For generations, visitors remarked that the old portrait's gaze seemed to follow them across the room.\n\nWhether this was imagination, a trick of light, or something else remains uncertain.",
  },
};

export const AUTHORED_INVESTIGATION_NOTES_BY_CLUE: Record<string, AuthoredInvestigationNote> = {
  "crimson-eye-opened": {
    journalKey: "clue:crimson-eye-opened",
    entry: {
      title: "Crimson Eye Opened",
      text: "When the Red Gem was placed within the ritual circle, a crimson eye appeared briefly within the stone.\n\nThe phenomenon ceased moments later and could not be reproduced.",
      category: "Investigation Notes",
      clueId: "crimson-eye-opened",
    },
  },
};

export function getAuthoredFamilyFragmentMemoranda(clueId: string): AuthoredMemorandaEntry | undefined {
  return AUTHORED_FAMILY_FRAGMENT_MEMORANDA[clueId];
}
