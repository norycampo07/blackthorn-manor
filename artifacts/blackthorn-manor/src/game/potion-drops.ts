export const POTION_ITEM_IDS = [
  "green-potion",
  "clear-potion",
  "purple-potion",
  "blue-potion",
] as const;

export type PotionItemId = (typeof POTION_ITEM_IDS)[number];

export const RANDOM_POTION_DROP_TABLE: ReadonlyArray<{
  itemId: PotionItemId;
  weight: number;
}> = [
  { itemId: "green-potion", weight: 40 },
  { itemId: "clear-potion", weight: 30 },
  { itemId: "purple-potion", weight: 20 },
  { itemId: "blue-potion", weight: 10 },
];

export function isPotionItemId(itemId: string): itemId is PotionItemId {
  return POTION_ITEM_IDS.includes(itemId as PotionItemId);
}

export function drawRandomPotion(random: () => number = Math.random): PotionItemId {
  const roll = random() * 100;
  let boundary = 0;
  for (const entry of RANDOM_POTION_DROP_TABLE) {
    boundary += entry.weight;
    if (roll < boundary) return entry.itemId;
  }
  return RANDOM_POTION_DROP_TABLE.at(-1)!.itemId;
}
