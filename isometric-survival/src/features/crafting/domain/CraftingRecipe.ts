import type { ItemAmount } from "../../inventory/domain/Inventory";

export interface CraftingRecipe {
  readonly id: string;
  readonly name: string;
  readonly ingredients: readonly ItemAmount[];
  readonly outputs: readonly ItemAmount[];
  readonly durationSeconds?: number;
}

export function validateRecipe(recipe: CraftingRecipe): void {
  if (!recipe.id.trim() || !recipe.name.trim()) {
    throw new Error("Recipe id dan name wajib diisi.");
  }
  if (recipe.ingredients.length === 0 || recipe.outputs.length === 0) {
    throw new Error("Recipe harus memiliki ingredients dan outputs.");
  }
  for (const entry of [...recipe.ingredients, ...recipe.outputs]) {
    if (!entry.itemId.trim() || !Number.isSafeInteger(entry.quantity) || entry.quantity <= 0) {
      throw new RangeError("Recipe item quantity harus bilangan bulat positif.");
    }
  }
  if (recipe.durationSeconds !== undefined &&
      (!Number.isFinite(recipe.durationSeconds) || recipe.durationSeconds < 0)) {
    throw new RangeError("durationSeconds tidak boleh negatif.");
  }
}
