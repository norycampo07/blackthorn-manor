export const WEAPON_ITEM_IDS = [
  "kitchen-knife",
  "silver-crucifix",
  "rusty-revolver",
  "blackthorn-dagger",
  "lantern",
] as const;

export const ARMOR_ITEM_IDS = ["chainmail", "heavy-coat"] as const;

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
      return "Deals 3 damage; 4 against Lord Blackthorn.";
    case "rusty-revolver":
      return `Deals 5 damage; 7 against the Butler. ${currentCharges ?? 1} round${currentCharges === 1 ? "" : "s"} remain.`;
    case "silver-crucifix":
      return "Deals 2 damage; 4 against the Hanging Lady.";
    case "lantern":
      return "Deals 1 damage; 4 against the Shadow Hound or Bat Swarm.";
    case "kitchen-knife":
      return "50% chance to deal 3 damage per hit; otherwise deals 1.";
    case "chainmail":
      return "Reduces damage received by 1 against the Watcher and Bell Ringer.";
    case "heavy-coat":
      return "While equipped, has a 40% chance to reduce each incoming damage hit by 1.";
    case "keepers-tome":
      return "+2 damage against the Keeper while carried.";
    case "family-seal-ring":
      return "While carried, reduce damage and FEAR from Lord Blackthorn by 1.";
    default:
      return "Its effect is revealed when selected in combat.";
  }
}
