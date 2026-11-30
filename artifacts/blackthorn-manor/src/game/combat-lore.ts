export type DialogueStage = "start" | "three-quarter" | "half" | "quarter" | "defeat";
const LINES: Record<string, Partial<Record<DialogueStage, string>>> = {
  watcher: { half: "You chose the wrong path.", quarter: "Others stood where you stand now.", defeat: "You will too." },
  keeper: { half: "You should not have come this far.", quarter: "What waits ahead was never meant for you.", defeat: "Then the burden is yours." },
  wellspeaker: { half: "You've come so far already.", quarter: "There are other depths beyond this one.", defeat: "Then may it remain sleeping..." },
  kindred: { half: "Never one without the other.", quarter: "So many forgotten.", defeat: "Remember us." },
  "bell-ringer": { half: "*Bell rings once.*", quarter: "Another arrives.", defeat: "The bell has been rung." },
  butler: { start: "You should have left when the gate was still open.", half: "You have persisted longer than most.", quarter: "The Master must not wake.", defeat: "I have failed this house." },
  "hanging-lady": { start: "You should not remember me.", half: "I tried to leave.", quarter: "Do not trust the Manor.", defeat: "Thank... you." },
  "shadow-hound": { start: "A low growl emerges from the darkness.", half: "The creature circles beyond the lantern light.", quarter: "The Hound snaps at your throat.", defeat: "The beast retreats a step. The darkness behind it does not." },
  "bat-swarm": { start: "Hundreds of wings erupt from the darkness.", half: "The swarm briefly forms an unnatural shape.", quarter: "A voice seems to whisper through the wings.", defeat: "The swarm collapses. For a brief moment, a human silhouette appears. Then vanishes." },
  "lord-blackthorn": { half: "You should not have come here.", quarter: "You were never meant to reach this place.", defeat: "The human shape breaks open." },
  demon: { start: 'The figure staggers.\nFor a moment, the chamber grows silent.\n\nThen the voice changes.\n\n"Please..."', "three-quarter": "If you stand against me, then stand against death itself!", half: "I would not let them take another!", quarter: "I was close to...", defeat: "I was too late..." },
};
export const combatDialogue = (id: string, phase: string, stage: DialogueStage) => LINES[id === "lord-blackthorn" && phase === "demon" ? "demon" : id]?.[stage] ?? "";
export const defeatNarrative = (id: string, finalWords?: string) => ({
  watcher: 'The figure begins to fade into the surrounding darkness.\n\nOne final sentence remains.\n\n"You will too."',
  keeper: 'The Keeper lowers its head.\nOne final sentence follows.\n\n"Then the burden is yours."',
  wellspeaker: 'As the figure sinks back into the darkness below, a final whisper rises from the depths.\n\n"Then may it remain sleeping..."',
  kindred: 'The figures slowly separate into shadows.\nOne final voice lingers after the others fade.\n\n"Remember us."',
  "bell-ringer": 'The bell slips from the figure\'s grasp.\nAs it strikes the stone floor, a final note echoes through the sanctuary.\n\n"The bell has been rung."',
  butler: 'The Butler lowers his head.\n\nHis loyalty remains unshaken, even in defeat.\n\n“I have failed this house.”',
  'hanging-lady': 'The rope loosens.\n\nThe Lady’s distorted form flickers and grows still.\n\n“Thank... you.”',
  'shadow-hound': 'The beast recoils into the darkness.\n\nIts shape collapses into shadow and smoke.\n\nThe darkness remains.',
  'bat-swarm': 'The swarm scatters.\n\nFor a brief moment, the wings form a human silhouette.\n\nThen it is gone.',
  'lord-blackthorn': `The figure staggers.\n\nFor a moment, the chamber grows still.\nThen one final sentence escapes him.\n\n"${finalWords ?? "I was too late..."}"`,
}[id] ?? 'The room falls silent.');
export function weaknessBonus(monster: string, item: string) {
  if (monster === "keeper" && item === "keepers-tome") return 2;
  const weaknesses: Record<string, string[]> = {
    "shadow-hound": ["lantern"], "bat-swarm": ["lantern", "matchbox"],
    "hanging-lady": ["silver-crucifix"], butler: ["rusty-revolver"],
    "lord-blackthorn": ["clear-potion", "blackthorn-dagger"],
  };
  if (!weaknesses[monster]?.includes(item)) return 0;
  if (item === "lantern") return 3;
  if (item === "silver-crucifix" || item === "rusty-revolver") return 2;
  return 1;
}
export const COMBAT_ATMOSPHERE = [
  "The candle flame bends against a wind that should not exist.",
  "The darkness shifts.", "The Manor listens.", "A floorboard answers your step a moment too late.",
];
