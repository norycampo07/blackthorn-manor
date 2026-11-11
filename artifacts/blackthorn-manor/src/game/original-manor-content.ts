import type { Room, StoryChoice } from "./content";

function placeholder(id: string, label: string, description: string): StoryChoice {
  return { id, label, description, placeholder: true };
}

export const ORIGINAL_MANOR_ROOMS: Room[] = [
  {
    id: "ancient-entrance",
    title: "Ancient Entrance",
    subtitle: "A threshold worn by time",
    description: `A vast hall stretches before you, framed by towering arches and weathered stone worn smooth by the passing centuries.

Though faded by time, the symbols upon the tattered banners still command attention, their presence lending an air of significance to the space.

Above the central archway rests a strange crest.

Its unfamiliar design stands apart from everything around it, as though it once carried a meaning that has long since been forgotten.

Despite the age of the structure, little here feels accidental.

You linger briefly within the hall before continuing onward.`,
    atmosphere: "Stone / Threshold",
    exits: ["stone-halls", "foundations", "secret-tunnel"],
    choices: [
      {
        id: "ancient-entrance-upper-walkways",
        label: "Observe the Upper Walkways",
        description: "Ruined walkways rise high above the hall.",
        discoveryCard: true,
        oneTimeEvent: {
          id: "caretaker-sighting-1",
          text: "Your attention drifts toward the upper reaches of the hall.\n\nAmong the ruined walkways high above, a distant figure stands motionless. Too far away to make out clearly, the figure appears to be watching the hall below.\n\nFor several moments, the figure never moves.\nWhen you look again, it is gone.\nThe walkway stands empty.\n\nPerhaps it was never there at all.",
          repeatText: "The upper walkway stands empty.",
        },
      },
      { id: "ancient-entrance-broken-statue", label: "Examine the Broken Statue", description: "Fragments of a damaged statue rest against the wall." },
      { id: "ancient-entrance-pillars", label: "Examine the Pillars", description: "Massive pillars support the ancient hall." },
    ],
  },
  {
    id: "stone-halls",
    title: "Stone Halls",
    subtitle: "Carved from stone",
    description: `The passage widens into a series of grand halls carved entirely from stone.

Though centuries have left their mark upon the walls, the craftsmanship remains difficult to ignore.

Along one wall, a large stone relief has somehow survived the passing years.

Time has worn away many of its details, yet the scene it depicts still seems important enough to draw your attention.

Most of the surrounding decoration has faded beyond recognition, leaving only scattered traces of whatever once occupied these halls.

You pause briefly to study the surrounding halls.`,
    atmosphere: "Stone / Echo",
    exits: ["ancient-entrance", "foundations", "keepers-chamber", "keepers-enclave"],
    choices: [
      { id: "stone-halls-wall-panel", label: "Inspect the Damaged Wall Panel", description: "Examine the worn stone relief." },
      { id: "stone-halls-upper-galleries", label: "Look Across the Upper Galleries", description: "Stone walkways circle the upper reaches of the chamber." },
      { id: "stone-halls-weathered-reliefs", label: "Examine the Weathered Reliefs", description: "Worn carvings cover the surrounding walls." },
    ],
  },
  {
    id: "foundations",
    title: "Foundations",
    subtitle: "Older than the rooms above",
    description: `The deeper portions of the structure reveal the immense foundations upon which everything above now rests.

Massive stone pillars disappear into the darkness overhead while narrow channels cut through the floor in deliberate patterns.

The scale of the construction is difficult to ignore.

Whatever purpose these chambers once served, they were built with an ambition rarely seen elsewhere within the manor.

The foundations feel older than the rooms above, as though they belonged to the structure long before the rest was built around them.

You move deeper into the expansive chamber, your footsteps echoing against the stone and lingering somewhere within the depths below.`,
    atmosphere: "Weight / Depth",
    exits: ["ancient-entrance", "stone-halls", "ancient-well", "crypts-and-catacombs"],
    choices: [
      { id: "foundations-stone-channels", label: "Study the Stone Channels", description: "Narrow channels cut across the floor in deliberate lines." },
      { id: "foundations-support-columns", label: "Examine the Support Columns", description: "Massive columns rise through the foundations." },
    ],
  },
  {
    id: "ancient-well",
    title: "Ancient Well",
    subtitle: "The darkness below",
    description: `The chamber opens around a vast stone well that descends farther than the eye can follow.

Time has worn away much of the surrounding stone, yet the well itself remains remarkably intact.

Several carved recesses line portions of the surrounding wall, suggesting that the area once served a purpose beyond providing water.

The darkness below offers no answers.

You remain at the edge of the well for a moment before finally looking away.`,
    atmosphere: "Depth / Silence",
    exits: ["foundations", "keepers-enclave", "crypts-and-catacombs", "winding-passages"],
    choices: [
      { id: "ancient-well-stones", label: "Examine the Well Stones", description: "Carved recesses interrupt the stones around the well." },
      { id: "ancient-well-offering-shelf", label: "Inspect the Offering Shelf", description: "A narrow shelf is set into the surrounding stone." },
      { id: "ancient-well-depths", label: "Peer Into the Depths", description: "Darkness conceals the bottom of the well." },
    ],
  },
  {
    id: "crypts-and-catacombs",
    title: "Crypts & Catacombs",
    subtitle: "Names worn from stone",
    description: `Rows of stone tombs stretch into the darkness, their surfaces worn smooth by time.

Many of the inscriptions have deteriorated beyond recognition, leaving little behind but names, fragments, and empty space.

A weathered effigy rests among the dead, its features obscured by age and damage.

Roots have forced their way through portions of the chamber, winding between stone and earth as though the distinction no longer matters.

The silence here feels different from the rest of the Original Manor.

The air is still and dry. Every sound seems to linger longer than expected before fading into the maze of corridors beyond, swallowed by shadows that offer little indication of where they lead.

You pause among the tombs for a moment before continuing through the chamber.`,
    atmosphere: "Stone / Silence",
    exits: ["foundations", "ancient-well", "sanctuary", "winding-passages"],
    choices: [
      { id: "crypts-weathered-effigy", label: "Examine the Weathered Effigy", description: "A weathered monument rests among the dead." },
      { id: "crypts-burial-alcoves", label: "Search the Burial Alcoves", description: "Rows of burial alcoves line the surrounding walls.", discoveryBeforeLuck: true },
      { id: "crypts-listen", label: "Listen Within the Catacombs", description: "The silence carries through the adjoining chambers." },
    ],
  },
  {
    id: "keepers-chamber",
    title: "Keeper's Chamber",
    subtitle: "Records left undisturbed",
    description: `A vast circular chamber opens before you, its walls lined with towering shelves filled with ancient records and forgotten volumes.

Dust has settled over nearly every surface, yet remarkably little appears disturbed.

The chamber feels old beyond measure.

And yet, impossibly, it has endured.

Faded banners hang motionless between shelves crowded with books, scrolls, instruments, and objects whose original purpose is no longer immediately clear.

At the far end of the chamber, a hooded figure sits motionless beside a desk.

More records occupy the surrounding shelves as though the chamber was intended to preserve knowledge as much as contain it.

You take a moment to examine the chamber more closely.`,
    atmosphere: "Records / Dust",
    exits: ["stone-halls"],
    choices: [
      { id: "keepers-chamber-shelves", label: "Examine the Shelves", description: "The shelves hold the remains of countless records and journals." },
      { id: "keepers-chamber-desk", label: "Inspect the Desk", description: "One item on the desk remains intact." },
      { id: "keepers-chamber-hooded-figure", label: "Investigate the Hooded Figure", description: "A hooded figure sits motionless beside the desk." },
    ],
  },
  {
    id: "keepers-enclave",
    title: "Keeper's Enclave",
    subtitle: "Work arranged around a flame",
    description: `A vast circular chamber opens before you, its stone floor arranged around a massive brazier that dominates the center of the room.

Rows of worktables occupy the surrounding floor, their surfaces crowded with weathered records, broken tools, and objects whose original purpose is no longer immediately clear. Shelves and alcoves line the walls beyond, while narrow stairways connect sections of the chamber built at different heights.

Though centuries have passed since the chamber was last occupied, remarkably little appears out of place. Dust blankets much of the enclave, yet the room retains an unusual sense of order, as though the people who once worked here expected to return.

The brazier remains the chamber's unmistakable focal point. Every table, walkway, and workstation seems arranged around it, while countless traces of long-forgotten activity linger throughout the surrounding space.

You make your way around the edge of the enclave, examining the remnants left behind as you decide where to begin your search.`,
    atmosphere: "Order / Ash",
    exits: ["stone-halls", "ancient-well", "winding-passages"],
    choices: [
      { id: "keepers-enclave-registry", label: "Examine the Keeper Registry", description: "A registry rests among the records." },
      { id: "keepers-enclave-brazier", label: "Examine the Central Brazier", description: "The worktables are arranged around the central brazier." },
      { id: "keepers-enclave-workstations", label: "Observe the Empty Workstations", description: "The surrounding workstations appear to have been abandoned in an orderly manner." },
    ],
  },
  {
    id: "sanctuary",
    title: "The Sanctuary",
    subtitle: "A chamber for remembrance",
    description: `The passage opens into a vast chamber whose towering stone walls disappear into darkness high above. Time has claimed portions of the structure, yet much of the room remains standing, its immense scale difficult to ignore.

A massive stone slab rises behind a raised dais at the far end of the chamber. Age has worn away many of its details, but the monument continues to dominate the space, drawing the eye from nearly every corner of the sanctuary.

Atop the dais rests a stone chest unlike anything else within the room. Its surface bears the marks of centuries, yet neither time nor decay appears to have weakened it. Whatever purpose it once served, it endures long after everything around it has begun to crumble.

Small candles burn throughout the chamber, their scattered light revealing weathered carvings, fractured walkways, and silent alcoves built into the surrounding walls. Though abandoned long ago, traces of deliberate care remain visible throughout the sanctuary.

You make your way toward the center of the chamber, taking in the towering structure before deciding where to begin your search.`,
    atmosphere: "Stone / Ceremony",
    exits: ["crypts-and-catacombs", "ritual-chamber"],
    choices: [
      { id: "sanctuary-dais", label: "Ascend the Dais", description: "A stone chest rests atop the raised dais." },
      { id: "sanctuary-stone-slab", label: "Examine the Stone Slab", description: "A narrow seam runs through the weathered stone." },
      { id: "sanctuary-candles", label: "Observe the Candles", description: "Small flames burn throughout the sanctuary." },
      {
        ...placeholder("sanctuary-broken-chest", "Examine the Broken Stone Chest", "The stone chest stands open."),
        requiresDefeatedMonster: "lord-blackthorn",
        highlightWhenAvailable: true,
        oneTimeEvent: {
          id: "sanctuary-broken-chest-examined",
          text: "The broken stone chest stands open. Its contents remain undisturbed.",
          repeatText: "The broken chest stands open.",
        },
      },
    ],
  },
  {
    id: "winding-passages",
    title: "Winding Passages",
    subtitle: "Every turn resembles the last",
    description: `The passage opens into a maze of narrow corridors that twist through the depths of the Original Manor. Arched ceilings rise overhead while countless branching routes disappear into the surrounding darkness.

The architecture here differs from the rest of the structure. The passages curve where straight routes would suffice. Intersections appear at irregular intervals. Some corridors seem designed to lead somewhere, while others feel as though they were intended only to continue.

Weathered archways stand throughout the maze, their surfaces worn by time yet still bearing traces of deliberate craftsmanship. Repeating symbols appear in unexpected places, while sections of the surrounding stonework seem almost identical despite leading in different directions.

The deeper portions of the passages offer few landmarks. Every route feels capable of becoming another, and every turn reveals yet another corridor stretching beyond the reach of the available light.

You pause at the nearest junction, studying the surrounding archways before choosing a path forward.`,
    atmosphere: "No Landmark / Endless",
    exits: ["ancient-well", "crypts-and-catacombs", "keepers-enclave", "ritual-chamber", "mysterious-room"],
    choices: [
      { id: "winding-passages-approach-archways", label: "Approach the Archways", description: "Three inscriptions mark the routes ahead.", discoveryCard: true,
        oneTimeEvent: {
          id: "winding-passages-archways-approached",
          text: "The passage divides into three separate routes.\nAncient inscriptions rest above each archway.\n\nPROMISED\n\nNOTHING\n\nUNBOUND\n\nYou consider which path to take.",
          repeatText: "The three archways wait beneath their inscriptions.",
        } },
      { id: "winding-passages-inscription", label: "Read the Passage Inscription", description: "Only fragments of the words above the archways remain legible." },
      { id: "winding-passages-trace-walls", label: "Trace the Passage Walls", description: "The stonework repeats from one passage to the next." },
    ],
  },
  {
    id: "mysterious-room",
    title: "The Mysterious Room",
    subtitle: "A door without explanation",
    description: `The final passage opens into a small circular chamber.

After the scale of the Original Manor, the room feels almost unremarkable. Bare stone walls curve around the chamber, interrupted only by shallow alcoves and the occasional fracture left behind by age. A pale shaft of light descends from an opening high above, illuminating the center of the room while leaving the edges in shadow.

Directly opposite the entrance stands a single wooden door.

The door appears ordinary.

No elaborate carvings cover its surface. No symbols mark its frame. Nothing about it suggests it should exist at the end of the journey that brought you here.

And yet, despite the chamber's simplicity, your attention continually returns to the door.

A faint distortion shimmers around its edges, subtle enough to disappear whenever you try to focus on it directly.

You remain within the chamber for a moment before turning your attention to the only door in sight.`,
    atmosphere: "Stone / Stillness",
    exits: ["winding-passages"],
    choices: [
      { id: "mysterious-room-door", label: "Examine the Door", description: "A single wooden door stands opposite the entrance.", once: true },
      { id: "mysterious-room-walls", label: "Examine the Walls", description: "Bare stone curves around the small chamber.", once: true,
        discoveryCard: true, oneTimeEvent: {
          id: "mysterious-room-walls-examined",
          text: "The surrounding walls are plain stone.\n\nNo markings.\nNo carvings.\nNo hidden symbols.\n\nNothing appears out of place.",
          repeatText: "The walls remain plain and unmarked.",
        } },
      { id: "mysterious-room-floor", label: "Examine the Floor", description: "A pale shaft of light falls across the stone floor.", once: true,
        discoveryCard: true, oneTimeEvent: {
          id: "mysterious-room-floor-examined",
          text: "A thin layer of dust covers the floor.\nAside from your own footprints, nothing disturbs the surface.\n\nThe room offers no clue as to why it was hidden.",
          repeatText: "Only your footprints disturb the dust.",
        } },
    ],
  },
];

export const ORIGINAL_MANOR_ROOM_OVERRIDES: Record<string, Partial<Room>> = {
  chapel: {
    exits: ["library", "master-bedroom"],
  },
  "secret-tunnel": {
    exits: ["cellar", "front-gate", "ancient-entrance"],
  },
  "ritual-chamber": {
    description: `The passage opens into a colossal circular chamber whose immense height vanishes into darkness overhead. Towering pillars surround a vast stone floor marked by ancient circular patterns that converge at the center of the room.

Tattered banners hang motionless between the pillars, their faded symbols barely visible beneath centuries of age and neglect. Suspended iron rings hang high above the chamber while shafts of pale light descend from openings far overhead, illuminating only fragments of the space below.

At the center of the chamber lies a broad circular platform stained by countless years of use. Beyond it, an elevated altar stands against the far wall beneath a towering banner whose design has somehow endured where so much else has faded.

The chamber is silent.

No drifting water echoes here. No distant movement disturbs the air. The vast hall seems content to wait, unchanged by the centuries that have passed around it.

You descend the final steps and make your way toward the center of the chamber.`,
    exits: ["sanctuary", "winding-passages"],
    choices: [
      { id: "ritual-chamber-approach-circle", label: "Stand Inside the Circle", description: "Ancient grooves converge at the center of the chamber." },
      { id: "ritual-chamber-red-eye", label: "Set the Red Gem into the Stone Eye", description: "A hollow eye is carved into the stone.", requires: "red-gem", once: true, discoveryBeforeLuck: true },
      { id: "ritual-chamber-confront", label: "Approach the Waiting Figure", description: "A lone figure waits beside the ritual circle." },
    ],
  },
  "tower-observatory": {
    exits: ["master-bedroom", "nursery", "secret-tunnel"],
  },
};

export const MYSTERIOUS_ROOM_GATE = {
  puzzleStateField: "windingPassagesSolved",
  keeperMonsterId: "keeper",
  trueEyeItemId: "true-eye",
} as const;

/** Room IDs registered as part of the Original Manor expansion. */
export const ORIGINAL_MANOR_ROOM_IDS = ORIGINAL_MANOR_ROOMS.map(room => room.id);

/** Rooms temporarily marked collapsed while the player is inside the Mysterious Room. */
export const MYSTERIOUS_ROOM_COLLAPSE_ROOM_IDS = [
  ...ORIGINAL_MANOR_ROOM_IDS.filter(roomId => roomId !== "mysterious-room"),
  "ritual-chamber",
] as const;
