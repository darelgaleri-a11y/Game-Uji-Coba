import { validateRecipe, type CraftingRecipe } from "./CraftingRecipe";
import type { ItemCatalog } from "../../inventory/domain/ItemCatalog";

export class RecipeCatalog {
  private readonly recipes = new Map<string, CraftingRecipe>();

  constructor(private readonly items: ItemCatalog) {}

  register(recipe: CraftingRecipe): void {
    validateRecipe(recipe);
    if (this.recipes.has(recipe.id)) throw new Error(`Recipe '${recipe.id}' sudah terdaftar.`);
    for (const entry of [...recipe.ingredients, ...recipe.outputs]) {
      this.items.get(entry.itemId);
    }
    this.recipes.set(recipe.id, Object.freeze({
      ...recipe,
      ingredients: recipe.ingredients.map((entry) => ({ ...entry })),
      outputs: recipe.outputs.map((entry) => ({ ...entry })),
    }));
  }

  get(recipeId: string): CraftingRecipe {
    const recipe = this.recipes.get(recipeId);
    if (!recipe) throw new Error(`Recipe '${recipeId}' tidak ditemukan.`);
    return recipe;
  }

  getAll(): readonly CraftingRecipe[] {
    return [...this.recipes.values()];
  }
}
