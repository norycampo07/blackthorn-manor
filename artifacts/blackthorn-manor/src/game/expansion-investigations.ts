import type { InvestigationScene, InvestigationHotspot } from "./investigations";
import { TORN_PAGE_DETAILS } from "./expansion-journal";

const note = (id: string, tooltip: string, bounds: InvestigationHotspot["bounds"], text: string): InvestigationHotspot =>
  ({ id, tooltip, bounds, journal: { title: tooltip, text, category: "Investigation Notes" } });

const keyNames = [
  "Library", "Dining Room", "Kitchen", "Master Bedroom", /* empty hook */ "Nursery",
  "Cellar", "Music Room", "Grand Ballroom", "Winter Garden", "Guest Suite", "Archives",
];
const keyColumns = [13, 26, 39, 52, 78, 13, 26, 39, 52, 65, 78];
const cardNames = [
  "Staff Access Record", "Room Access Record", "Maintenance Schedule",
  "Inventory Ledger", "Heating System Report",
];

export const EXPANSION_INVESTIGATIONS: InvestigationScene[] = [
  {
    id: "portrait-gallery-empty-frame", roomId: "portrait-gallery",
    actionLabel: "The Empty Frame", replaceChoiceId: "gallery-frame",
    description: "Examine the empty frame and its exposed backing board.",
    asset: "images/investigate-portrait-gallery-empty-frame.webp",
    idleText: "The backing remains where the portrait once hung.",
    hotspots: [
      note("impression", "Portrait Impression", [23, 23, 44, 21], "A faded rectangular shadow remains where a portrait once hung. The portrait was displayed here for many years before being removed."),
      note("panel", "Hidden Panel", [58, 45, 22, 7], "Subtle seams reveal a concealed panel built into the backing board. The frame contains a hidden compartment."),
      { id: "catch", tooltip: "Brass Catch", bounds: [73, 54, 8, 7], requires: ["panel"],
        reading: { title: "Brass Catch", text: "A small brass catch opens the concealed panel. The compartment was intentionally constructed as a hiding place." },
      },
      note("nameplate", "Missing Nameplate", [30, 85, 36, 5], "The identification plaque has been removed. Visible screw holes remain. Not only was the portrait removed. Its identity was removed as well."),
      note("hardware", "Hanging Hardware", [41, 0, 18, 9], "The frame has been removed and rehung multiple times. It appears to have been accessed repeatedly."),
      { id: "compartment", tooltip: "Examine the opened compartment", bounds: [59, 62, 20, 7], requires: ["panel", "catch"],
        clueId: "torn-journal-page-iii", journal: TORN_PAGE_DETAILS["torn-journal-page-iii"], completesChoiceId: "gallery-frame",
        itemStory: "The compartment has already been searched. Its contents have been removed. Only a single torn journal page remains.",
      },
    ],
  },
  {
    id: "butlers-office-key-panel", roomId: "butlers-office",
    actionLabel: "The Butler's Key Panel", replaceChoiceId: "office-key-panel",
    description: "Examine the keys and administrative records on the steward's panel.",
    asset: "images/investigate-butlers-office-key-panel.webp",
    idleText: "Brass keys hang above the record slots.",
    hotspots: [
      ...keyNames.map((room, i) => note(`key-${i}`, `${room} Key`, [keyColumns[i], i < 5 ? 24 : 49, 9, 17], `A brass key assigned to the ${room}.`)),
      ...cardNames.map((title, i) => note(`card-${i}`, title, [15 + (i < 4 ? i : 5) * 12.4, 68, 8, 7],
        [
          "An ordinary staff access record, listing routine administrative entries.",
          "A room access record kept with the panel's daily paperwork.",
          "A routine maintenance schedule for the household staff.",
          "An inventory ledger used for ordinary supplies and fittings.",
          "A heating system report recording routine maintenance.",
        ][i])),
      note("empty-hook", "Empty Key Hook", [65, 24, 9, 17], "One hook remains empty. The surrounding brass is polished from years of use. Whatever key belonged here was handled often."),
      note("missing-card", "Missing Record Card", [64, 68, 8, 7], "A corresponding record slot is empty. The documentation appears to have been intentionally removed."),
      { id: "lower-compartment", tooltip: "Lower Compartment", bounds: [25, 79, 49, 10], requiredItem: "butler-key",
        clueId: "torn-journal-page-i", journal: TORN_PAGE_DETAILS["torn-journal-page-i"], completesChoiceId: "office-key-panel",
        itemStory: "A single torn journal page rests in the unlocked lower compartment. Most of the original contents are gone.",
      },
    ],
  },
  {
    id: "trophy-room-centerpiece", roomId: "trophy-room",
    actionLabel: "The Blackthorn Challenge Cup", replaceChoiceId: "trophy-cup",
    description: "Examine the cup, the crest, and the display above the fireplace.",
    asset: "images/investigate-trophy-room-centerpiece.webp",
    idleText: "The cup stands between two matching bronze stags.",
    hotspots: [
      note("cup", "Great Blackthorn Challenge Cup", [36, 30, 28, 24], "The centerpiece trophy of the display. Something about its orientation feels slightly wrong. A faint wear mark beneath the base suggests the cup once faced another direction."),
      note("crest", "Blackthorn Tree Crest", [37, 11, 27, 19], "The official Blackthorn family crest. A leafless tree spreads its roots and branches across the shield. Age has darkened the metal."),
      note("fireplace", "Fireplace", [21, 73, 58, 22], "Only faint embers remain among the ash. The fireplace appears undisturbed."),
      note("left-stag", "Left Stag", [8, 28, 29, 25], "A bronze stag watches over the display. The craftsmanship is exceptional."),
      note("right-stag", "Right Stag", [66, 27, 27, 26], "A matching bronze stag. Its posture mirrors the opposing figure."),
      { id: "rotate-cup", tooltip: "Rotate Cup", bounds: [38, 53, 24, 4], requires: ["cup"],
        clueId: "torn-journal-page-ii", journal: TORN_PAGE_DETAILS["torn-journal-page-ii"], completesChoiceId: "trophy-cup",
        itemStory: "You return the cup to its proper orientation. A hidden mechanism activates, revealing a torn journal page. A passage opens behind the display.",
        message: "The route behind the display is now accessible.", discoveryTitle: "Hidden Passage Unlocked",
        discoveryId: "hidden-passage-unlocked",
      },
    ],
  },
];
