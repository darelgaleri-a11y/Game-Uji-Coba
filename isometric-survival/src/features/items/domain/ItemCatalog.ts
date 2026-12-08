export type ItemCategory = "resource" | "material" | "tool" | "food" | "building";
export interface ItemDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: ItemCategory;
  readonly maxStack: number;
  readonly description: string;
}
const ITEMS: readonly ItemDefinition[] = [
  { id: "wood", name: "Kayu", category: "resource", maxStack: 99, description: "Kayu hasil mengumpulkan pohon." },
  { id: "stone", name: "Batu", category: "resource", maxStack: 99, description: "Batu hasil mengumpulkan bongkahan." },
  { id: "fiber", name: "Serat", category: "resource", maxStack: 99, description: "Serat tumbuhan." },
  { id: "berry", name: "Buah beri", category: "food", maxStack: 20, description: "Buah liar." },
  { id: "stone_axe", name: "Kapak batu", category: "tool", maxStack: 1, description: "Alat survival dasar." },
  { id: "campfire_kit", name: "Perlengkapan api unggun", category: "building", maxStack: 5, description: "Bahan api unggun." },
];
export class ItemCatalog {
  private readonly items = new Map(ITEMS.map((item) => [item.id, item]));
  get(id: string): ItemDefinition | undefined { return this.items.get(id); }
  require(id: string): ItemDefinition {
    const item = this.get(id);
    if (!item) throw new Error(`Item tidak dikenal: ${id}`);
    return item;
  }
  getAll(): readonly ItemDefinition[] { return [...this.items.values()]; }
}
