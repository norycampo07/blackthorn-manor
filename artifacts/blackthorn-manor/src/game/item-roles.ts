export const WEAPON_ITEM_IDS = [
  "kitchen-knife",
  "silver-crucifix",
  "rusty-revolver",
  "blackthorn-dagger",
  "lantern",
] as const;

export const ARMOR_ITEM_IDS = ["chainmail"] as const;

export const CONSUMABLE_ITEM_IDS = [
  "clear-potion",
  "blue-potion",
  "green-potion",
  "purple-potion",
  "matchbox",
] as const;

export const PASSIVE_RELIC_ITEM_IDS = [
  "keepers-tome",
  "skull-ring",
  "true-eye",
] as const;

export function isWeaponItem(id: string): boolean {
  return (WEAPON_ITEM_IDS as readonly string[]).includes(id);
}

export function isArmorItem(id: string): boolean {
  return (ARMOR_ITEM_IDS as readonly string[]).includes(id);
}

export function equipmentEffectText(id: string, currentCharges?: number): string {
  switch (id) {
    case "blackthorn-dagger":
      return "+3 damage when used; +1 against Lord Blackthorn.";
    case "rusty-revolver":
      return `+4 damage when used; ${currentCharges ?? 1} round${currentCharges === 1 ? "" : "s"} remain.`;
    case "silver-crucifix":
      return "+2 damage when used; +1 against the Hanging Lady and Lord Blackthorn.";
    case "lantern":
      return "+2 damage when used; +1 against the Shadow Hound and Bat Swarm.";
    case "kitchen-knife":
      return "A basic weapon for active combat use.";
    case "chainmail":
      return "Reduces damage received by 1 against the Watcher and Bell Ringer.";
    case "keepers-tome":
      return "+2 damage against the Keeper while carried.";
    default:
      return "Its effect is revealed when selected in combat.";
  }
}
