export type LuckEncounter = {
  id: string; room: string; title: string; story: string; success: string; failure: string;
  item?: string; clue?: string; clueOnFailure?: string; damage?: number; fear?: number; secret?: boolean;
  randomItems?: string[]; actionOnly?: boolean; choiceId?: string;
  repeatable?: boolean;
};
export const HIDDEN_HEIR_PAGE_POPUP_TEXT = "Someone went to great lengths to remove this page.\n\nOr perhaps to preserve it.";

export const LUCK_ENCOUNTERS: LuckEncounter[] = [
  { id: "gate-hedge", room: "front-gate", title: "BENEATH THE THORNS", story: "Something pale catches between the hedge roots. The gate begins to swing toward your hand.", success: "You free a dry matchbox before the iron teeth close.", failure: "The gate catches your fingers.", item: "matchbox", damage: 1 },
  { id: "hall-frame", room: "entrance-hall", title: "THE FALLING PORTRAIT", story: "A portrait begins to tilt above your shoulder.", success: "You move aside. The frame crashes to the floor.", failure: "The frame strikes your shoulder.", damage: 1 },
  { id: "hall-hinge", room: "entrance-hall", title: "A BORROWED WALL", story: "A draught moves behind the family portraits. One frame seems to breathe.", success: "A concealed hinge reveals the mason's account of rooms built inside other rooms.", failure: "The frame shuts on your hand before you can read.", clue: "hidden-architecture", damage: 1, secret: true },
  { id: "library-latch", room: "library", title: "THE BOOK THAT MOVED", story: "An atlas leans from the shelf. A concealed mechanism ticks inside the wall.", success: "You catch the book. Its weight opens a seam in the masonry: a hidden passage.", failure: "The shelf pitches forward. Books and broken oak rain across your shoulders.", clue: "hollow-library-wall", damage: 2, fear: 1, secret: true },
  { id: "library-clear", room: "library", title: "BEHIND THE BOOKS", story: "A loose volume conceals a glass stopper. The shelves shiver as you reach.", success: "You lift an intact clear vial from a compartment behind the books.", failure: "The glass retreats into the shelf. Something on the other side touches your fingers.", item: "clear-potion", fear: 1 },
  { id: "library-purple", room: "library", title: "THE ALCHEMIST'S MARGIN", story: "A violet stain leads to a sealed niche beneath the writing desk.", success: "A purple vial rests inside the niche. Its label has been deliberately erased.", failure: "The niche snaps shut. The violet stain spreads into the shape of an eye.", item: "purple-potion", fear: 1 },
  { id: "bedroom-key", room: "master-bedroom", title: "BENEATH THE FLOOR", story: "One floorboard gives beneath your heel.", success: "You uncover a small brass key beneath a torn wedding veil.", failure: "The board breaks and catches your ankle.", item: "brass-key", damage: 1 },
  { id: "bedroom-blue", room: "master-bedroom", title: "THE SECRET DRAWER", story: "The mirror reflects an open drawer. In the room itself, the drawer is closed.", success: "Your fingers find the hidden catch. A blue vial lies in velvet.", failure: "The reflected hand closes around your wrist.", item: "blue-potion", fear: 1 },
  { id: "bedroom-page", room: "master-bedroom", title: "THE MISSING PAGE", story: "A page flutters beneath the bed, although the windows are shut.", success: HIDDEN_HEIR_PAGE_POPUP_TEXT, failure: "The paper turns to ash. You hear someone reading your name.", clue: "hidden-heir-page", fear: 1, secret: true },
  { id: "dining-chain", room: "dining-room", title: "THE CHANDELIER", story: "A chain snaps overhead.", success: "You leap clear. The chandelier explodes across the floor.", failure: "Falling debris strikes you. The table has another place set.", damage: 2, fear: 1 },
  { id: "dining-cabinet", room: "dining-room", title: "THE SERVING CABINET", story: "A false bottom shifts beneath the silverware.", success: "A silver crucifix lies beneath the tarnished spoons.", failure: "The cabinet closes with the force of a jaw.", item: "silver-crucifix", damage: 1 },
  { id: "chapel-stone", room: "chapel", title: "UNDER THE ALTAR", story: "A loose altar stone moves. Something whispers beneath it.", success: "The whisper fades. A burial inscription reveals the sealed stair beneath the chapel.", failure: "The whisper reaches your ear. It knows where you sleep.", clue: "chapel-burial", fear: 1, secret: true },
  { id: "chapel-vial", room: "chapel", title: "THE RELIQUARY", story: "A concealed altar compartment holds a vial beside a blackened ribbon.", success: "You retrieve the clear vial without disturbing the ribbon.", failure: "The ribbon tightens around your wrist, then falls limp.", item: "clear-potion", fear: 1 },
  { id: "cellar-barrel", room: "cellar", title: "THE ROLLING BARREL", story: "A barrel rolls from its rack. Behind it, a supply niche opens.", success: "You step clear and find a green vial in the forgotten cache.", failure: "The barrel knocks you against the stone. Chains stir overhead.", item: "green-potion", damage: 2, fear: 1 },
  { id: "cellar-rope", room: "cellar", title: "THE SUPPLY CACHE", story: "A crate shifts beneath the wine rack.", success: "A coiled rope lies beneath its false bottom.", failure: "The rack collapses against your shoulder.", item: "rope", damage: 1 },
  { id: "tunnel-boulder", room: "secret-tunnel", title: "THE DISTANT RUMBLE", story: "Something is accelerating toward you through the passage.", success: "You dive into a narrow niche. A massive stone crashes past.", failure: "The boulder catches you before you can react.", damage: 2, fear: 1 },
  { id: "tunnel-name", room: "secret-tunnel", title: "THE HIDDEN ALCOVE", story: "A loose stone reveals a narrow alcove. A name has been scratched beneath it.", success: "First Heir Name\n\nThe name survived.\n\nWhatever accompanied it did not.", failure: "The stone slides shut. The name is spoken from inside the wall.", clue: "first-heir-name", fear: 1, secret: true },
  { id: "tower-star", room: "tower-observatory", title: "THE FORGOTTEN CHART", story: "A trunk of star charts shifts beneath the observatory stair.", success: "A chart aligns the dead star with a concealed door. A hidden passage becomes clear.", failure: "The stair gives beneath your foot.", clue: "star-door", damage: 1, fear: 1, secret: true },
  { id: "kitchen-cupboard", room: "kitchen", title: "THE DRY-GOODS CUPBOARD",
    story: "You reach among the old supplies and sealed jars.",
    success: "One intact potion survives among the spoiled preserves.",
    failure: "The cupboard contains old supplies and spoiled preserves.\n\nNothing useful remains.",
    randomItems: ["clear-potion", "green-potion", "blue-potion", "purple-potion"], actionOnly: true },
  { id: "staircase-runner", room: "grand-staircase", title: "THE SLIPPING RUNNER",
    story: "The worn stair runner slides beneath your foot. Your hand reaches for the balustrade.",
    success: "You catch the rail before your footing gives way.",
    failure: "Your knee strikes the edge of a step before you regain your balance.", damage: 1 },
  { id: "boathouse-plank", room: "boathouse", title: "THE GIVING BOARD",
    story: "A damp board bends beneath your weight. Black water moves below the gap.",
    success: "You step onto a sound beam before the board breaks.",
    failure: "The board gives way. Cold water closes around your ankle before you pull yourself free.", damage: 1, fear: 1 },
  { id: "ancient-entrance-pillars", room: "ancient-entrance", title: "THE FALLING ARCH",
    story: "As you study the pillars, a sharp crack echoes through the hall. Stone shifts high above you.",
    success: "You throw yourself clear as the central arch collapses. Dust fills the hall; the upper walkways remain above you.",
    failure: "A falling stone strikes your shoulder before you dive clear. The central arch collapses, and dust fills the hall.",
    clue: "an-older-architecture", clueOnFailure: "an-older-architecture",
    damage: 1, choiceId: "ancient-entrance-pillars", actionOnly: true },
  { id: "crypt-burial-alcoves", room: "crypts-and-catacombs", title: "Among the Alcoves",
    story: "Not every alcove has remained untouched by time.\nOccasionally, a useful item may be discovered among the forgotten remains.",
    success: "Among the forgotten remains, you find an intact potion.",
    failure: "The alcoves offer nothing but dust and silence.",
    randomItems: ["clear-potion", "blue-potion", "green-potion", "purple-potion"],
    choiceId: "crypts-burial-alcoves", actionOnly: true },
  { id: "winding-passages-wrong-turn-luck", room: "winding-passages", title: "A Narrow Chance",
    story: "A sealed vial of Holy Water rests among the fallen stones.",
    success: "You recover the vial before the passage folds back upon itself.",
    failure: "The passage offers no aid this time.",
    item: "clear-potion", actionOnly: true, repeatable: true },
  { id: "ritual-red-eye", room: "ritual-chamber", title: "THE CRIMSON EYE",
    story: "The crimson eye suddenly flares with a deep red light.\nFor a brief moment, something pushes back from the darkness beyond the chamber.",
    success: "You stumble backward as the light fades.\nWhatever reached toward the chamber retreats once more.",
    failure: "A pulse of force erupts from the crimson eye.\nThe impact throws you to the ground before the chamber falls silent once again.",
    damage: 2, clue: "crimson-eye-opened", clueOnFailure: "crimson-eye-opened",
    choiceId: "ritual-chamber-red-eye", actionOnly: true },
];
export function availableLuckEvents(room: string, seen: string[], inventory: string[], clues: string[]) {
  return LUCK_ENCOUNTERS.filter(event => !event.actionOnly && event.room === room && !seen.includes(event.id)
    && (!event.item || !inventory.includes(event.item)) && (!event.clue || !clues.includes(event.clue)));
}
