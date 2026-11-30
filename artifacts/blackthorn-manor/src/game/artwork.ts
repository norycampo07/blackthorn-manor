/**
 * Central registry for artwork. Missing entries intentionally use the in-game
 * gothic placeholder, so adding a new image never requires changing UI logic.
 */
export const ARTWORK = {
  home: "/images/home.webp",
  rooms: {
    "grand-staircase": "/images/grand-staircase.webp",
    "grand-ballroom": "/images/grand-ballroom.webp",
    "music-room": "/images/music-room.webp",
    "portrait-gallery": "/images/portrait-gallery.webp",
    archives: "/images/archives.webp",
    "winter-garden": "/images/winter-garden.webp",
    "butlers-office": "/images/butlers-office.webp",
    "trophy-room": "/images/trophy-room.webp",
    "hidden-passage": "/images/hidden-passage.webp",
    "guest-suite": "/images/guest-suite.webp",
    boathouse: "/images/boathouse.webp",
    "barricaded-hall": "/images/barricaded-hall.webp",
    "front-gate": "/images/front-gate.webp",
    "entrance-hall": "/images/entrance-hall.webp",
    library: "/images/library.webp",
    "dining-room": "/images/dining-room.webp",
    kitchen: "/images/kitchen.webp",
    "servant-corridor": "/images/servant-corridor.webp",
    chapel: "/images/chapel.webp",
    "master-bedroom": "/images/master-bedroom.webp",
    nursery: "/images/nursery.webp",
    cellar: "/images/cellar.webp",
    "secret-tunnel": "/images/secret-tunnel.webp",
    "ritual-chamber": "/images/ritual-chamber.webp",
    "tower-observatory": "/images/tower-observatory.webp",
    "ancient-entrance": "/images/ancient-entrance.webp",
    "stone-halls": "/images/stone-halls.webp",
    foundations: "/images/foundations.webp",
    "ancient-well": "/images/ancient-well.webp",
    "crypts-and-catacombs": "/images/crypts-and-catacombs.webp",
    "keepers-chamber": "/images/keepers-chamber.webp",
    "keepers-enclave": "/images/keepers-enclave.webp",
    sanctuary: "/images/sanctuary.webp",
    "winding-passages": "/images/winding-passages.webp",
    "mysterious-room": "/images/mysterious-room.webp",
  } satisfies Record<string, string>,
  monsters: {
    watcher: "/images/the-watcher.webp",
    keeper: "/images/the-keeper.webp",
    wellspeaker: "/images/wellspeaker.webp",
    kindred: "/images/the-kindred.webp",
    "bell-ringer": "/images/the-bell-ringer.webp",
    butler: "/images/butler.webp",
    "shadow-hound": "/images/shadow-hound-gallery.webp",
    "bat-swarm": "/images/bat-swarm.webp",
    "hanging-lady": "/images/hanging-lady.webp",
    "lord-blackthorn": "/images/lord-blackthorn.webp",
    "lord-blackthorn-demon": "/images/lord-blackthorn-phase2.webp",
  } satisfies Record<string, string>,
  items: {
    "butler-key": "/images/butler-key.webp",
    "brass-key": "/images/brass-key.webp",
    "silver-crucifix": "/images/silver-crucifix.webp",
    lantern: "/images/lantern.webp",
    matchbox: "/images/matchbox.webp",
    "rusty-revolver": "/images/rusty-revolver.webp",
    rope: "/images/rope.webp",
    "clear-potion": "/images/clear-potion.webp",
    "purple-potion": "/images/purple-potion.webp",
    "blue-potion": "/images/blue-potion.webp",
    "green-potion": "/images/green-potion.webp",
    "ancient-diary": "/images/ancient-diary.webp",
    "blackthorn-journal": "/images/blackthorn-journal.webp",
    "blackthorn-dagger": "/images/blackthorn-dagger.webp",
    "kitchen-knife": "/images/icon-table-knife.png",
    "heavy-coat": "/images/icon-heavy-coat.png",
    "family-seal-ring": "/images/family-seal-ring.webp",
    "red-gem": "/images/red-gem.webp",
    "unknown-key": "/images/keepers-key.webp",
    "keepers-tome": "/images/keepers-tome.webp",
    chainmail: "/images/chainmail.webp",
    "skull-ring": "/images/skull-ring.webp",
    "true-eye": "/images/true-eye.webp",
  } satisfies Record<string, string>,
  itemIcons: {
    "blackthorn-dagger": "/images/icon-blackthorn-dagger.webp",
    "kitchen-knife": "/images/icon-table-knife.png",
    "heavy-coat": "/images/icon-heavy-coat.png",
    "silver-crucifix": "/images/icon-silver-crucifix.png",
    "clear-potion": "/images/icon-clear-potion.png",
    "blue-potion": "/images/icon-blue-potion.png",
    "green-potion": "/images/icon-green-potion.png",
    "purple-potion": "/images/icon-purple-potion.png",
    "blackthorn-journal": "/images/icon-blackthorn-journal.webp",
    "butler-key": "/images/icon-butler-key.webp",
    "family-seal-ring": "/images/icon-family-seal-ring.webp",
    "keepers-tome": "/images/icon-keepers-tome.webp",
    "red-gem": "/images/icon-red-gem.webp",
    "skull-ring": "/images/icon-skull-ring.webp",
    chainmail: "/images/icon-chainmail.webp",
    "unknown-key": "/images/icon-keepers-key.webp",
  } satisfies Record<string, string>,
  endings: {
    true: "/images/true-ending.webp",
  } satisfies Record<string, string>,
  events: {
    "blackthorn-transformation": "/images/lord-blackthorn-phase2.webp",
    "burned-hallway": "/images/burned-hallway.webp",
    "quarantine-room": "/images/quarantine-room.webp",
    "barricaded-room": "/images/barricaded-room.webp",
  } satisfies Record<string, string>,
} as const;

export const artForRoom = (id: string) => ARTWORK.rooms[id as keyof typeof ARTWORK.rooms];
export const artForHome = () => ARTWORK.home;
export const artForMonster = (id: string, demonPhase = false) =>
  demonPhase && id === "lord-blackthorn"
    ? ARTWORK.monsters["lord-blackthorn-demon"]
    : ARTWORK.monsters[id as keyof typeof ARTWORK.monsters];
export const artForEncounter = (id: string) => ({
  watcher: "/images/encounter-the-watcher.webp",
  keeper: "/images/encounter-the-keeper.webp",
  wellspeaker: "/images/encounter-wellspeaker.webp",
  kindred: "/images/encounter-the-kindred.webp",
  "bell-ringer": "/images/encounter-the-bell-ringer.webp",
  "lord-blackthorn": "/images/encounter-lord-blackthorn.webp",
  butler: "/images/encounter-butler.webp",
  "bat-swarm": "/images/encounter-bat-swarm.webp",
  "shadow-hound": "/images/encounter-shadow-hound.webp",
  "hanging-lady": "/images/encounter-the-hanging-lady.webp",
}[id] ?? artForMonster(id));
export const artForItem = (id: string) => ARTWORK.items[id as keyof typeof ARTWORK.items];
export const iconForItem = (id: string) =>
  ARTWORK.itemIcons[id as keyof typeof ARTWORK.itemIcons] ?? artForItem(id);
export const artForEnding = (id: string) => ARTWORK.endings[id as keyof typeof ARTWORK.endings];

// Coordinates are percentages of the full illustration, not of a cropped viewport.
// Reserved for a later exploration feature; no hotspots are active in this pass.
export interface ArtworkHotspot {
  id: string;
  choiceId: string;
  xPercent: number;
  yPercent: number;
  label: string;
}
export const ROOM_HOTSPOTS: Record<string, ArtworkHotspot[]> = {};
