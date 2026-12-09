import { Inventory } from "../../inventory/domain/Inventory";
import { RecipeCatalog } from "../domain/RecipeCatalog";
export type CraftingResult =
  | { readonly status: "crafted"; readonly recipeId: string }
  | { readonly status: "missing-recipe" | "missing-ingredients" | "inventory-full" };
export class CraftingService {
  private readonly inventory: Inventory;
  private readonly recipes: RecipeCatalog;

  constructor(inventory: Inventory, recipes: RecipeCatalog) {
    this.inventory = inventory;
    this.recipes = recipes;
  }
  craft(id: string): CraftingResult {
    const recipe = this.recipes.get(id);
    if (!recipe) return { status: "missing-recipe" };
    if (recipe.ingredients.some((part) => this.inventory.getQuantity(part.itemId) < part.quantity)) return { status: "missing-ingredients" };
    if (!this.inventory.applyTransaction(recipe.ingredients, recipe.outputs)) return { status: "inventory-full" };
    return { status: "crafted", recipeId: id };
  }
}
