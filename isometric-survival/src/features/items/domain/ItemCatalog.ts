import { ItemCatalog as BaseItemCatalog } from "../../inventory/domain/ItemCatalog";

export type ItemDefinition = {
  id: string;
  name: string;
  category: "resource" | "material" | "consumable" | "tool" | "building";
  maxStack: number;
};
export type ItemCategory = ItemDefinition["category"];

const DEFAULT_ITEMS: readonly ItemDefinition[] = [
  { id: "wood", name: "Kayu", category: "resource", maxStack: 99 },
  { id: "stone", name: "Batu", category: "resource", maxStack: 99 },
  { id: "fiber", name: "Serat", category: "material", maxStack: 99 },
  { id: "berry", name: "Buah beri", category: "consumable", maxStack: 20 },
  { id: "stone_axe", name: "Kapak batu", category: "tool", maxStack: 1 },
  { id: "campfire_kit", name: "Perlengkapan api unggun", category: "building", maxStack: 5 },
];

/** M6 default catalog built on the existing Inventory catalog implementation. */
export class ItemCatalog extends BaseItemCatalog {
  constructor(items: readonly ItemDefinition[] = DEFAULT_ITEMS) {
    super(items);
  }
}
