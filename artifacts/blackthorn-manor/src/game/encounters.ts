import { monsterById } from "./content";

type EncounterContent = { description: string; narrative: string };

/** Encounter introductions are independent of combat dialogue and Memoranda. */
const ENCOUNTERS: Record<string, EncounterContent> = {
  watcher: {
    description: "A distant figure stands motionless beyond the archway.\nIts features remain impossible to distinguish.",
    narrative: "Someone stands ahead.\n\nThe distance is not great.\nAnd yet every detail seems to slip away whenever you attempt to focus upon it.\n\nThe figure remains perfectly still.\n\nWatching.\nWaiting.\n\nThen it takes a step toward you.",
  },
  keeper: {
    description: "A lone figure waits at the end of the passage.\nThe surrounding darkness seems unwilling to approach any closer.",
    narrative: "The final corridor comes to an end.\n\nSomeone is already there.\nThe figure neither advances nor retreats.\nFor several moments, the silence remains unbroken.\n\nThen the figure slowly raises its head.",
  },
  wellspeaker: {
    description: "Something stirs within the depths of the ancient well.\nThe shape rising from below should not fit through the opening.",
    narrative: 'You lean over the well and stare into the darkness below.\n\nFor a moment, nothing happens.\nThen the water begins to ripple.\n\nA shape slowly rises from the depths.\nBefore it fully emerges, a voice drifts upward from somewhere beneath the surface.\n\nSoft.\nPatient.\nWelcoming.\n\n"Come closer."\n\nThe water settles.\nThe voice remains.',
  },
  kindred: {
    description: "Several figures stand among the tombs.\nNone appear entirely still.",
    narrative: "Shapes emerge between the surrounding crypts.\n\nOne becomes several.\nSeveral become many.\n\nFor a moment it becomes difficult to tell where one figure ends and another begins.\n\nThe chamber remains silent.\nYet the gathering seems aware of your presence.\n\nOne by one, the figures turn toward you.",
  },
  "bell-ringer": {
    description: "A solitary figure stands beside the dais.\nA rusted bell hangs motionless from one hand.",
    narrative: "The figure remains perfectly still.\nThe chamber is silent.\n\nFor a moment, it appears no different from the surrounding stone monuments.\nThen the bell rings.\n\nThe sound should fade.\nIt does not.\n\nThe note lingers unnaturally throughout the sanctuary.\nLong after the bell has stopped moving.",
  },
  "lord-blackthorn": {
    description: "A solitary figure stands within the ritual chamber.\nWhat remains of the man is difficult to separate from what he has become.",
    narrative: "The vast chamber stands silent.\nAt its center, a lone figure waits beside the ritual circle.\n\nFor generations, the Blackthorn family searched for answers beneath the estate.\n\nTheir trail ends here.\n\nThe figure slowly turns.\nFor the briefest moment, something familiar remains.\n\nThen it is gone.",
  },
  butler: {
    description: "His white gloves are spotless. His face is not.",
    narrative: "A gloved hand settles on your shoulder. The Butler asks whether you are staying for supper.",
  },
  "shadow-hound": {
    description: "A dog-shaped absence with too many joints.",
    narrative: "Your voice answers from the dark, then runs toward you on four long legs.",
  },
  "bat-swarm": {
    description: "A storm of wings, each one whispering a different name.",
    narrative: "The passage widens into a hidden chamber.\n\nSomething stirs in the darkness above.\n\nThe sound of wings fills the air.",
  },
  "hanging-lady": {
    description: "She hangs without a rope, turning slowly toward the sound of your pulse.",
    narrative: "A rope creaks above the altar. No rope is there.",
  },
};

export function getEncounterContent(id: string): EncounterContent {
  return ENCOUNTERS[id] ?? { description: monsterById(id)?.description ?? "", narrative: "" };
}

export const WINDING_MONSTERS = ["watcher", "kindred", "bell-ringer"] as const;
export const WINDING_EQUIPMENT = ["chainmail", "skull-ring", "keepers-tome"] as const;
