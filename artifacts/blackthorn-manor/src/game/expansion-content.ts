import type { Room } from "./content";

/** Environmental exploration only. Future chapter outlines are deliberately excluded. */
export const EXPANSION_ROOMS: Room[] = [
  {
    id: "grand-staircase", title: "Grand Staircase", subtitle: "Steps worn smooth",
    description: "The broad staircase rises between carved balustrades. Pale light lies across the worn steps; above them, a landing follows the curve of the walls.\n\nDust gathers along the edges of the carpet, leaving its faded centre exposed.",
    atmosphere: "Height / Stillness", exits: ["entrance-hall", "grand-ballroom", "portrait-gallery", "guest-suite"],
    choices: [
      { id: "staircase-carpet", label: "Examine the stair carpet", description: "The centre has worn thin. The pattern survives beneath the edge of each tread." },
      { id: "staircase-rail", label: "Inspect the balustrade", description: "Many hands have polished the wood smooth. Dust remains deep inside the carving." },
    ],
  },
  {
    id: "grand-ballroom", title: "Grand Ballroom", subtitle: "A floor without dancers",
    description: "Chandeliers hang over an expanse of empty floor. Tall windows interrupt the walls at measured intervals. The room's symmetry makes each displaced chair conspicuous.\n\nYour footsteps travel farther here than you expect.",
    atmosphere: "Space / Echo", exits: ["grand-staircase", "music-room", "winter-garden"],
    choices: [
      { id: "ballroom-floor", label: "Examine the dance floor", description: "Long scratches cross the boards near the wall, where furniture has been dragged aside." },
      { id: "ballroom-chandelier", label: "Look up at the chandeliers", description: "The surviving glass catches the light unevenly. Several pendants are missing." },
    ],
  },
  {
    id: "music-room", title: "Music Room", subtitle: "The instruments stand silent",
    description: "An instrument waits among the room's neglected furnishings. Dust softens the edges of the music stand; the seating is arranged toward it.\n\nNothing plays. You listen anyway.",
    atmosphere: "Silence / Resonance", exits: ["grand-ballroom", "portrait-gallery"],
    choices: [
      { id: "music-stand", label: "Inspect the music stand", description: "A pale rectangle marks the place where sheet music once rested. Nothing readable remains." },
      { id: "music-seating", label: "Examine the chairs", description: "Their upholstery is faded where the window light reaches it." },
    ],
  },
  {
    id: "portrait-gallery", title: "Portrait Gallery", subtitle: "An absence among faces",
    description: "Frames crowd the gallery walls. Tarnished gilt surrounds darkened portraits, their painted surfaces broken by fine cracks.\n\nOne frame retains its place without its portrait. The backing board is exposed.",
    atmosphere: "Gilt / Absence", exits: ["grand-staircase", "music-room", "archives"],
    choices: [{ id: "gallery-frame", label: "Inspect the empty frame", description: "Examine the exposed backing and its fittings." }],
  },
  {
    id: "archives", title: "Archives", subtitle: "The work of keeping things",
    description: "Shelves and storage fill the archive. Paper has yellowed at its exposed edges; the smell of dry bindings hangs in the still air.\n\nAmong the ordinary administrative material lies a heavy brass key.",
    atmosphere: "Paper / Dust", exits: ["portrait-gallery", "butlers-office", "trophy-room"],
    choices: [
      { id: "archives-key", label: "Examine the brass key", description: "A heavy brass key bearing the inventory mark of Blackthorn Manor's chief steward. The metal shows clear signs of frequent use.", once: true },
      { id: "archives-bindings", label: "Inspect the stored bindings", description: "Faded labels and worn covers record the ordinary business of maintaining a large house. You leave them in their order." },
    ],
  },
  {
    id: "winter-garden", title: "Winter Garden", subtitle: "Under clouded glass",
    description: "Cold light filters through the garden's glass. Plants press into the spaces left by neglected paths and furnishings.\n\nMoisture gathers on the panes. Beyond them, the view is indistinct.",
    atmosphere: "Glass / Damp", exits: ["grand-ballroom", "boathouse"],
    choices: [
      { id: "garden-glass", label: "Examine the glass", description: "Condensation runs down the inside of the panes, collecting against the frames." },
      { id: "garden-path", label: "Inspect the path", description: "Fallen leaves have gathered along its edges. The paving remains passable." },
      { id: "garden-pedestal", label: "Examine the Empty Pedestal", description: "A circular mark remains beneath the glass canopy." },
      { id: "garden-roses", label: "Examine the Wild Roses", description: "Among the thorned branches, something metallic catches the light." },
    ],
  },
  {
    id: "butlers-office", title: "Butler's Office", subtitle: "Everything in its place",
    description: "The office is compact and orderly. Its furniture bears the wear of daily work rather than display.\n\nAn elaborate key panel occupies a prominent place. One hook is empty.",
    atmosphere: "Order / Brass", exits: ["servant-corridor", "archives"],
    choices: [{ id: "office-key-panel", label: "Inspect the key panel", description: "Examine the keys, record cards, and lower fittings." }],
  },
  {
    id: "trophy-room", title: "Trophy Room", subtitle: "Victoria non sine pretio",
    description: "A trophy display dominates the room. A cup stands beneath the Blackthorn tree crest, flanked by bronze stags and crossed weapons.\n\nBelow it, the fireplace holds the last faint embers beneath the ash.",
    atmosphere: "Bronze / Embers", exits: ["archives", "hidden-passage"],
    choices: [{ id: "trophy-cup", label: "Inspect the trophy display", description: "Examine the Blackthorn Challenge Cup and the objects surrounding it." }],
  },
  {
    id: "guest-suite", title: "Guest Suite", subtitle: "A room prepared for a stay",
    description: "A broad bed, travel trunks, and writing furniture fill the guest suite. Flowers have dried in their vase. A small lamp offers a pool of light against the dark furnishings.\n\nThe room is quiet enough to hear the weather at the windows.",
    atmosphere: "Velvet / Stillness", exits: ["grand-staircase"],
    choices: [
      { id: "suite-trunk", label: "Inspect the trunk", description: "Its lining is worn and empty. Nothing has been left beneath it." },
      { id: "suite-letter", label: "Read the letter", description: "A routine note concerns the preparation of the guest room. Damp has made the remaining lines illegible." },
      { id: "suite-flowers", label: "Examine the flowers", description: "The petals have dried without falling. You leave the brittle arrangement untouched." },
      { id: "suite-mirror", label: "Inspect the mirror", description: "Dust softens your reflection. The glass reveals only the room behind you." },
      { id: "suite-window", label: "Look through the window", description: "Rain blurs the glass. You can make out no usable route from here." },
    ],
  },
  {
    id: "boathouse", title: "Boathouse", subtitle: "At the water's edge",
    description: "Damp timber encloses the boathouse. Water reflects broken strips of light beneath the structure.\n\nThe air is cold and close. There is no onward route here.",
    atmosphere: "Timber / Water", exits: ["winter-garden"],
    choices: [
      { id: "boathouse-timber", label: "Inspect the timbers", description: "The wood is swollen with moisture. You keep to the sound boards." },
      { id: "boathouse-water", label: "Look at the water", description: "Small ripples break the reflection beneath the beams. You return to the dry threshold." },
    ],
  },
  {
    id: "hidden-passage", title: "Hidden Passage", subtitle: "Behind the trophy display",
    description: "The narrow passage leaves the Trophy Room behind. At its far end, a hall comes into view.\n\nYou can return the way you came.",
    atmosphere: "Narrow / Dust", exits: ["trophy-room", "barricaded-hall"], choices: [],
  },
  {
    id: "barricaded-hall", title: "Barricaded Hall", subtitle: "No farther",
    description: "Boards reinforce the hall's closed doors. Furniture stands pushed against the walls; scattered papers lie beneath the dust. A note reads: Keep Closed for the safety of all.\n\nEvery way onward is sealed. Only the passage behind you remains accessible.",
    atmosphere: "Boards / Silence", exits: ["hidden-passage"],
    choices: [
      { id: "barricade-boards", label: "Inspect the barricades", description: "Heavy boards have been fastened across the closed doors. None can be entered." },
      { id: "barricade-note", label: "Examine the posted note", description: "Keep Closed for the safety of all. There is no further instruction." },
      { id: "barricade-furniture", label: "Examine the displaced furniture", description: "Dust fills the tracks left by dragged furniture. Nothing offers a way beyond the barricades." },
    ],
  },
];

export const EXPANSION_LINKS: Record<string, string[]> = {
  "entrance-hall": ["grand-staircase"],
  "servant-corridor": ["butlers-office"],
};
