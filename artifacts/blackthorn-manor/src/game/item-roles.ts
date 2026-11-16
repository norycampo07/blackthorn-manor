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
  "brass-key",
] as const;

export const PASSIVE_RELIC_ITEM_IDS = [
  "keepers-tome",
  "skull-ring",
  "true-eye",
  "family-seal-ring",
] as const;

export const ONE_USE_KEY_ITEM_IDS = [
  "butler-key",
  "rope",
  "unknown-key",
] as const;

export function isWeaponItem(id: string): boolean {
  return (WEAPON_ITEM_IDS as readonly string[]).includes(id);
}

export function isArmorItem(id: string): boolean {
  return (ARMOR_ITEM_IDS as readonly string[]).includes(id);
}

export function isConsumableItem(id: string): boolean {
  return (CONSUMABLE_ITEM_IDS as readonly string[]).includes(id);
}

export function hasUsableItem(
  inventory: string[],
  itemCharges: Record<string, number>,
  id: string,
): boolean {
  if (!inventory.includes(id)) return false;
  if (!isConsumableItem(id)) return true;
  const defaultCharges = id === "matchbox" ? 7 : 1;
  return (itemCharges[id] ?? defaultCharges) > 0;
}

type ConsumableInventoryState = {
  inventory: string[];
  itemCharges: Record<string, number>;
  pocketsNewItemIds?: string[];
};

/** Spend one charge, or remove a one-use key after its purpose is fulfilled. */
export function consumeItemUse<T extends ConsumableInventoryState>(state: T, id: string, amount = 1): T {
  if (!state.inventory.includes(id)) return state;
  const itemCharges = { ...state.itemCharges };
  let inventory = state.inventory;
  let pocketsNewItemIds = state.pocketsNewItemIds;
  if (isConsumableItem(id)) {
    const defaultCharges = id === "matchbox" ? 7 : 1;
    const remaining = Math.max(0, (itemCharges[id] ?? defaultCharges) - amount);
    if (remaining > 0) {
      itemCharges[id] = remaining;
    } else {
      delete itemCharges[id];
      inventory = inventory.filter(itemId => itemId !== id);
      pocketsNewItemIds = pocketsNewItemIds?.filter(itemId => itemId !== id);
    }
  } else {
    delete itemCharges[id];
    inventory = inventory.filter(itemId => itemId !== id);
    pocketsNewItemIds = pocketsNewItemIds?.filter(itemId => itemId !== id);
  }
  return { ...state, inventory, itemCharges, pocketsNewItemIds } as T;
}

export function equipmentEffectText(id: string, currentCharges?: number): string {
  switch (id) {
    case "blackthorn-dagger":
      return "+3 damage when used; +1 against Lord Blackthorn.";
    case "rusty-revolver":
      return `+4 damage when used; ${currentCharges ?? 1} round${currentCharges === 1 ? "" : "s"} remain.`;
    case "silver-crucifix":
      return "+2 damage when used; +1 against the Hanging Lady.";
    case "lantern":
      return "+2 damage when used; +1 against the Shadow Hound and Bat Swarm.";
    case "kitchen-knife":
      return "A basic weapon for active combat use.";
    case "chainmail":
      return "Reduces damage received by 1 against the Watcher and Bell Ringer.";
    case "keepers-tome":
      return "+2 damage against the Keeper while carried.";
    case "family-seal-ring":
      return "While carried, reduce damage and FEAR from Lord Blackthorn by 1.";
    default:
      return "Its effect is revealed when selected in combat.";
  }
}
