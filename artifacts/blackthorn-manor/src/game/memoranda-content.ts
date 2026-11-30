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
  "counting-child": {
    title: "Counting Child",
    text: "A child can be heard counting behind a small service door. The counting stops when the door is opened. Beyond it lies only brick. Moments later, the counting begins again from one.",
  },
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
  "blackthorn-fall": {
    title: "Blackthorn's Fall",
    text: "Lord Blackthorn fell in the Ritual Chamber, but the Manor did not fall silent with him.\n\nThe confrontation marked a turning point, not an ending. The questions preserved in the House remain unanswered.",
  },
  "keepers-records": {
    title: "Keeper's Records",
    text: "Fragments of a deteriorated ledger suggest that the Original Manor itself was structured in the form of a seal.\n\nLarge sections of the record have been lost to age. The purpose of the seal and what it was intended to contain are no longer preserved.\nSeveral surviving entries express concern over an unidentified counter-action that the Keepers did not anticipate.\n\nNear the edge of one surviving page, a later note appears in different handwriting.\n\n\"What is it sealing from?\"",
  },
  "those-who-came-before": {
    title: "Those Who Came Before",
    text: "A surviving registry records generations of people who once occupied the Original Manor.\n\nMany names have faded beyond recognition. Others have been lost entirely to time. Several names throughout the record have been marked and underlined by a later reader.\n\nSome appear repeatedly. Others appear only once.\n\nThe reason for their selection is unclear.",
  },
};

export const AUTHORED_INVESTIGATION_NOTES_BY_CLUE: Record<string, AuthoredInvestigationNote> = {
  "returning-footprints": {
    journalKey: "clue:returning-footprints",
    entry: {
      title: "Returning Footprints",
      text: "Departing tracks end at the gate. The approaching ones are yours.",
      category: "Investigation Notes",
      clueId: "returning-footprints",
    },
  },
  "hollow-library-wall": {
    journalKey: "clue:hollow-library-wall",
    entry: {
      title: "Hollow Library Wall",
      text: "A narrow seam runs down the wall behind the atlas. A secret tunnel leads into the darkness beneath the Manor.",
      category: "Investigation Notes",
      clueId: "hollow-library-wall",
    },
  },
  "crimson-eye-opened": {
    journalKey: "clue:crimson-eye-opened",
    entry: {
      title: "Crimson Eye Opened",
      text: "When the Red Gem was placed within the ritual circle, a crimson eye appeared briefly within the stone.\n\nThe phenomenon ceased moments later and could not be reproduced.",
      category: "Investigation Notes",
      clueId: "crimson-eye-opened",
    },
  },
  "an-older-architecture": {
    journalKey: "clue:an-older-architecture",
    entry: {
      title: "An Older Architecture",
      text: "The architecture of the Ancient Entrance differs noticeably from that of the Blackthorn Wing.\n\nThe pillars follow unfamiliar proportions and construction methods rarely seen elsewhere within the estate.\nFragments of weathered banners and a damaged crest suggest the hall once held significance long before the Blackthorns arrived.\nThe collapse of the central arch exposed just how old the structure truly is.\n\nWhatever builders created this place worked according to traditions that have long since disappeared.",
      category: "Investigation Notes",
      clueId: "an-older-architecture",
    },
  },
  "defaced-figure": {
    journalKey: "clue:defaced-figure",
    entry: {
      title: "Defaced Figure",
      text: "Whoever damaged the panel focused almost entirely upon the central figure.\n\nThe surrounding structure was largely left untouched. Several features of the relief suggest it once served a purpose beyond decoration.\n\nIf a mechanism was ever present, it no longer functions.\nOr no longer appears to.",
      category: "Investigation Notes",
      clueId: "defaced-figure",
    },
  },
  "stone-channels": {
    journalKey: "clue:stone-channels",
    entry: {
      title: "Stone Channels",
      text: "The channels found throughout the Foundations appear to be part of the original construction rather than later modifications.\n\nTheir placement suggests they served a specific purpose beyond decoration. The pattern continues beyond the visible sections of the room.",
      category: "Investigation Notes",
      clueId: "stone-channels",
    },
  },
  "gathered-around-the-flame": {
    journalKey: "clue:gathered-around-the-flame",
    entry: {
      title: "Gathered Around the Flame",
      text: "The central brazier appears to have been the focal point of the chamber.\n\nWorkstations, records, and surrounding walkways all seem arranged in relation to it.",
      category: "Investigation Notes",
      clueId: "gathered-around-the-flame",
    },
  },
  "prayer-plaque": {
    journalKey: "clue:prayer-plaque",
    entry: {
      title: "Prayer Plaque",
      text: "A plaque attached to the stone chest contains a short inscription worn by centuries of age.\n\nWhat survives suggests the chest served a purpose beyond simple storage.",
      category: "Investigation Notes",
      clueId: "prayer-plaque",
    },
  },
  "forbidden-ritual": {
    journalKey: "clue:forbidden-ritual",
    entry: {
      title: "Forbidden Ritual",
      text: "The ritual circle appears to have been deliberately integrated into the chamber's design.\n\nThe grooves leading toward its center suggest repeated use over a long period of time. Standing within the circle creates the unsettling impression that something beneath the stone remains present.\n\nOne surviving inscription near the center reads:\n\n“The crimson eye watches where memory fails.”",
      category: "Investigation Notes",
      clueId: "forbidden-ritual",
    },
  },
  "effigy-inscription": {
    journalKey: "clue:effigy-inscription",
    entry: {
      title: "Effigy Inscription",
      text: "The inscription identifies an individual whose name has largely been erased by time.\n\nWhile much of the text has deteriorated, several repeated symbols remain visible throughout the carving. The meaning of those symbols is no longer clear.",
      category: "Investigation Notes",
      clueId: "effigy-inscription",
    },
  },
  "deliberate-confusion": {
    journalKey: "clue:deliberate-confusion",
    entry: {
      title: "Deliberate Confusion",
      text: "The inscriptions above the archways remain consistent.\nTheir positions do not.\n\nThe passages appear designed to encourage travelers to follow direction rather than meaning.\nThe arrangement feels intentional.",
      category: "Investigation Notes",
      clueId: "deliberate-confusion",
    },
  },
};

export function getAuthoredFamilyFragmentMemoranda(clueId: string): AuthoredMemorandaEntry | undefined {
  return AUTHORED_FAMILY_FRAGMENT_MEMORANDA[clueId];
}

/** Match drawer fragment IDs to the journal keys used by the saved new-entry state. */
export function getFamilyFragmentMemorandaId(
  clueId: string,
  entries: Record<string, { category?: string; clueId?: string; title?: string }>,
): string {
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const storedEntry = Object.entries(entries).find(([, entry]) =>
    entry.category === "Family Fragments"
    && (entry.clueId === clueId || Boolean(entry.title && slug(entry.title) === clueId)),
  );
  return storedEntry?.[0] ?? `clue:${clueId}`;
}

export function getAuthoredInvestigationNote(clueId: string): AuthoredInvestigationNote | undefined {
  return AUTHORED_INVESTIGATION_NOTES_BY_CLUE[clueId];
}
