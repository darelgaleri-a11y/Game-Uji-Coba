import type { InventoryChange } from "../../inventory/domain/Inventory";
export interface CraftingRecipe {
  readonly id: string; readonly name: string; readonly ingredients: readonly InventoryChange[];
  readonly outputs: readonly InventoryChange[]; readonly description: string;
}
export class RecipeCatalog {
  private readonly recipes = new Map<string, CraftingRecipe>();
  constructor(recipes: readonly CraftingRecipe[]) {
    for (const recipe of recipes) {
      if (!recipe.id.trim() || recipe.outputs.length === 0 || this.recipes.has(recipe.id)) throw new Error(`Resep tidak valid/duplikat: ${recipe.id}`);
      this.recipes.set(recipe.id, recipe);
    }
  }
  get(id: string): CraftingRecipe | undefined { return this.recipes.get(id); }
  getAll(): readonly CraftingRecipe[] { return [...this.recipes.values()]; }
}
export const DEFAULT_RECIPES: readonly CraftingRecipe[] = [
  { id: "stone_axe", name: "Kapak batu", ingredients: [{ itemId: "wood", quantity: 3 }, { itemId: "stone", quantity: 2 }, { itemId: "fiber", quantity: 1 }], outputs: [{ itemId: "stone_axe", quantity: 1 }], description: "Alat survival dasar." },
  { id: "campfire_kit", name: "Perlengkapan api unggun", ingredients: [{ itemId: "wood", quantity: 5 }, { itemId: "stone", quantity: 3 }], outputs: [{ itemId: "campfire_kit", quantity: 1 }], description: "Bahan api unggun sederhana." },
];
