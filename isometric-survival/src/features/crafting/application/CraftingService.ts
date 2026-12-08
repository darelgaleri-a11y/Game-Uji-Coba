import type { Inventory } from "../../inventory/domain/Inventory";
import type { RecipeCatalog } from "../domain/RecipeCatalog";

export type CraftResult =
  | { readonly success: true; readonly recipeId: string }
  | { readonly success: false; readonly reason: "unknown-recipe" | "missing-ingredients" | "inventory-full" };

export class CraftingService {
  constructor(private readonly recipes: RecipeCatalog) {}

  craft(recipeId: string, inventory: Inventory): CraftResult {
    let recipe;
    try {
      recipe = this.recipes.get(recipeId);
    } catch {
      return { success: false, reason: "unknown-recipe" };
    }

    if (!inventory.has(recipe.ingredients)) {
      return { success: false, reason: "missing-ingredients" };
    }

    if (!inventory.applyTransaction(recipe.ingredients, recipe.outputs)) {
      return { success: false, reason: "inventory-full" };
    }

    return { success: true, recipeId };
  }
}
