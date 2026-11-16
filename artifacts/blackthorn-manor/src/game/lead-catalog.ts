export type LeadState = "inactive" | "current" | "hidden" | "completed";
export type LeadCondition =
  | { item: string } | { entry: string } | { room: string } | { monster: string }
  | { event: string } | { puzzle: "winding-passages" }
  | { roomsVisitedInRegion: { regionId: string; minimum: number } }
  | { noCurrentLeads: true } | { currentLeadInRegion: string }
  | { currentLeadExcept: string[] }
  | { all: LeadCondition[] } | { any: LeadCondition[] };
export type LeadDefinition = {
  id: string; chapter: number; type: "primary" | "supporting"; order: number; regions?: string[];
  title: string; description: string; entries: string[];
  activation?: LeadCondition; completion?: LeadCondition; completionRequiresActivation?: boolean; placeholder?: boolean; bridge?: boolean;
};

// Narrative chapters are independent of Map Drawer regions.
export const LEAD_CHAPTERS = [
  "Arrival", "Behind Closed Doors", "Echoes of Glory", "Forgotten Records",
  "Original Manor", "The Ritual", "The Last Days", "Beyond the House",
  "The Edge of the Estate", "The Moor Gate",
] as const;
const clue = (id: string) => `clue:${id}`;
const item = (id: string): LeadCondition => ({ item: id });
const room = (id: string): LeadCondition => ({ room: id });
const all = (...conditions: LeadCondition[]): LeadCondition => ({ all: conditions });

export const LEADS: LeadDefinition[] = [
  {
    id: "manor-welcomes-you", chapter: 1, type: "primary", order: 1,
    title: "The Manor Welcomes You",
    description: "Find out why the Manor seems prepared for your arrival.",
    entries: ["returning-footprints", "blackthorn-portrait"].map(clue),
    completion: { any: ["library", "dining-room", "servant-corridor", "grand-staircase"].map(room) },
  },
  {
    id: "unrecorded-room", chapter: 2, type: "primary", order: 1,
    title: "The Unrecorded Room",
    description: "Trace the concealed space revealed by the hidden passage.",
    entries: [clue("hollow-library-wall")],
    completion: all(item("blackthorn-journal"), room("cellar")),
  },
  {
    id: "children-of-the-manor", chapter: 2, type: "supporting", order: 5,
    title: "The Children of the Manor",
    description: "Investigate the signs left in the Manor and what they suggest about the children who lived there.",
    entries: [clue("warm-cradle"), clue("music-box-tune"), "nursery-wooden-horse:saddle", clue("counting-child")],
    completion: item("red-gem"),
  },
  {
    id: "staff-missing-records", chapter: 2, type: "supporting", order: 3,
    title: "The Staff’s Missing Records",
    description: "Compare what the office records say with the access evidence that remains.",
    entries: ["butlers-office-key-panel:empty-hook", "butlers-office-key-panel:missing-card"],
    completion: item("torn-journal-page-i"),
  },
  {
    id: "unnamed-heir", chapter: 2, type: "supporting", order: 4,
    title: "The Unnamed Heir",
    description: "Trace the missing heir through the name and family records that survived.",
    entries: [clue("hidden-heir-page"), clue("first-heir-name"), "nursery-wooden-horse:nameplate"],
    completion: item("torn-journal-page-iii"),
  },
  {
    id: "witness-bound-below", chapter: 2, type: "supporting", order: 2,
    title: "The Witness Bound Below",
    description: "Discover what was bound beneath the Manor and why someone swore to keep it there.",
    entries: [clue("oath-under-stone"), "cellar-shrine:crest", "cellar-shrine:prisoner", "cellar-shrine:roots", "cellar-shrine:offering"],
    completion: item("blackthorn-dagger"),
  },
  {
    id: "former-glory", chapter: 3, type: "primary", order: 1,
    title: "The Blackthorns’ Former Glory",
    description: "Recover what the Manor’s surviving symbols say about the family’s public standing.",
    entries: ["trophy-room-centerpiece:cup"], completion: item("torn-journal-page-ii"),
  },
  {
    id: "fathers-love", chapter: 3, type: "supporting", order: 2,
    title: "A Father's Love", description: "", entries: [], placeholder: true,
  },
  {
    id: "music-to-remember", chapter: 3, type: "supporting", order: 3,
    title: "A Music to Remember", description: "", entries: [], placeholder: true,
  },
  {
    id: "journal-in-pieces", chapter: 4, type: "primary", order: 1,
    title: "A Journal in Pieces",
    description: "Recover the missing pages and follow the trail left behind by their author.",
    entries: ["torn-journal-page-i", "torn-journal-page-ii", "torn-journal-page-iii"].map(clue),
    completion: all({ entry: clue("adrian-blackthorn-journal") }, room("ancient-entrance")),
  },
  {
    id: "inherited-not-built", chapter: 4, type: "supporting", order: 2,
    title: "Inherited, Not Built",
    description: "Establish what the family inherited and what the records say about the estate.",
    entries: ["library-desk:ledger", "library-desk:atlas", "library-desk:letter", clue("family-fragment-i"), clue("hidden-architecture"), clue("an-older-architecture")],
    completion: room("secret-tunnel"),
  },
  {
    id: "family-record", chapter: 4, type: "supporting", order: 3,
    title: "The Family Record That Doesn’t Reconcile",
    description: "Determine why parts of the Blackthorn family history refuse to align.",
    entries: ["library-bookshelf:genealogy", "library-bookshelf:missing-volume", "library-bookshelf:correspondence"],
    completion: item("family-seal-ring"),
  },
  {
    id: "name-in-fragments", chapter: 4, type: "supporting", order: 4,
    title: "A Name in Fragments",
    description: "Piece together the identity of a figure whose presence lingers throughout the Manor.",
    entries: ["master-bedroom-wardrobe:monogram", "library-desk:letter", clue("mirror-memory")],
    completion: { entry: clue("adrian-blackthorn-journal") },
  },
  {
    id: "seal-beneath-manor", chapter: 5, type: "primary", order: 1, regions: ["original-manor"],
    title: "The Seal Beneath the Manor",
    description: "Trace the architecture and records that point to a structure older than the Blackthorn household.",
    entries: ["stone-channels", "keepers-records", "those-who-came-before", "gathered-around-the-flame"].map(clue),
    completion: { monster: "keeper" },
  },
  {
    id: "adrians-investigation", chapter: 5, type: "supporting", order: 2, regions: ["original-manor"],
    title: "Adrian’s Investigation",
    description: "Follow the recovered journal thread and the traces left by Adrian.",
    entries: ["adrian-blackthorn-journal", "passage-inscription", "carved-writings"].map(clue),
    activation: all(
      { entry: clue("adrian-blackthorn-journal") },
      { any: [{ entry: clue("passage-inscription") }, { entry: clue("carved-writings") }] },
    ),
    completionRequiresActivation: true,
    completion: { puzzle: "winding-passages" },
  },
  {
    id: "water-remembers", chapter: 5, type: "supporting", order: 3, regions: ["original-manor"],
    title: "What the Water Remembers",
    description: "Determine why the well seems to remember those who passed before it.",
    entries: [],
    activation: { any: [{ event: "ancient-well-offering-shelf" }, { event: "ancient-well-stones" }, { event: "wellspeaker-encounter" }] },
    completion: { monster: "wellspeaker" },
  },
  {
    id: "ritual-and-crimson-eye", chapter: 6, type: "primary", order: 1, regions: ["original-manor"],
    title: "The Ritual and the Crimson Eye",
    description: "Determine the purpose of the ritual performed beneath the Manor.",
    entries: ["forbidden-ritual", "crimson-eye-opened"].map(clue),
    completion: all({ entry: clue("blackthorn-fall") }, item("true-eye")),
  },
  {
    id: "interred-and-remembered", chapter: 6, type: "supporting", order: 2,
    title: "The Interred & The Remembered",
    description: "Piece together the story preserved among the dead.",
    entries: ["chapel-burial", "effigy-inscription", "prayer-plaque"].map(clue),
    completion: { monster: "kindred" },
  },
  {
    id: "awakening", chapter: 7, type: "primary", order: 1, title: "Awakening",
    description: "Find out the meaning of the mark you bear upon your palm.",
    entries: [], activation: { event: "mysterious-vision-complete" },
    completion: { event: "original-manor-completion-viewed" },
  },
  {
    id: "blackthorn-family-bridge", chapter: 1, type: "supporting", order: 99,
    title: "The Blackthorn Family",
    description: "Explore the Manor and uncover the history of the Blackthorn family.",
    entries: [], regions: ["blackthorn-wing"], bridge: true,
    activation: { all: [
      { roomsVisitedInRegion: { regionId: "blackthorn-wing", minimum: 3 } },
      { noCurrentLeads: true },
    ] },
    completion: { currentLeadExcept: ["manor-welcomes-you"] },
  },
  {
    id: "original-manor-bridge", chapter: 5, type: "supporting", order: 99,
    title: "The Original Manor",
    description: "Explore the ruins beneath the estate and uncover their purpose.",
    entries: [], regions: ["original-manor"], bridge: true,
    activation: { all: [
      { any: [
        "ancient-entrance", "stone-halls", "keepers-chamber", "foundations", "ancient-well",
        "crypts-and-catacombs", "keepers-enclave", "sanctuary", "winding-passages",
        "mysterious-room", "ritual-chamber",
      ].map(room) },
      { noCurrentLeads: true },
    ] },
    completion: { currentLeadInRegion: "original-manor" },
  },
  {
    id: "last-days-bridge", chapter: 7, type: "supporting", order: 99,
    title: "The Last Days",
    description: "Follow the final traces left by the Blackthorn family.",
    entries: [], regions: ["decline-wing"], bridge: true,
    activation: { all: [
      { event: "original-manor-completion-viewed" },
      { noCurrentLeads: true },
    ] },
    completion: { currentLeadInRegion: "decline-wing" },
  },
  ...[
    { chapter: 8, id: "grounds-beyond-house", title: "The Grounds Beyond the House" },
    { chapter: 9, id: "edge-of-estate", title: "The Edge of the Estate" },
    { chapter: 10, id: "moor-gate", title: "The Boundary at Moor Gate" },
  ].map(entry => ({ ...entry, type: "primary" as const, order: 1, description: "", entries: [], placeholder: true })),
];
