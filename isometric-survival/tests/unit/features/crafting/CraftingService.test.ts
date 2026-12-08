import { describe, expect, it } from "vitest";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { ItemCatalog } from "../../../../src/features/inventory/domain/ItemCatalog";
import { CraftingService } from "../../../../src/features/crafting/application/CraftingService";
import { RecipeCatalog } from "../../../../src/features/crafting/domain/RecipeCatalog";

function setup() {
  const items = new ItemCatalog([
    { id: "wood", name: "Wood", maxStack: 10, category: "resource" },
    { id: "stone", name: "Stone", maxStack: 10, category: "resource" },
    { id: "axe", name: "Axe", maxStack: 1, category: "tool" },
  ]);
  const recipes = new RecipeCatalog(items);
  recipes.register({
    id: "stone-axe",
    name: "Stone Axe",
    ingredients: [{ itemId: "wood", quantity: 3 }, { itemId: "stone", quantity: 2 }],
    outputs: [{ itemId: "axe", quantity: 1 }],
  });
  return {
    inventory: new Inventory(items, { slotCapacity: 5 }),
    crafting: new CraftingService(recipes),
  };
}

describe("CraftingService", () => {
  it("consumes ingredients and adds recipe output", () => {
    const { inventory, crafting } = setup();
    inventory.add("wood", 5);
    inventory.add("stone", 4);
    expect(crafting.craft("stone-axe", inventory)).toEqual({
      success: true,
      recipeId: "stone-axe",
    });
    expect(inventory.count("wood")).toBe(2);
    expect(inventory.count("stone")).toBe(2);
    expect(inventory.count("axe")).toBe(1);
  });

  it("does not mutate inventory when ingredients are missing", () => {
    const { inventory, crafting } = setup();
    inventory.add("wood", 5);
    expect(crafting.craft("stone-axe", inventory)).toEqual({
      success: false,
      reason: "missing-ingredients",
    });
    expect(inventory.count("wood")).toBe(5);
  });

  it("does not consume ingredients when output cannot fit", () => {
    const items = new ItemCatalog([
      { id: "wood", name: "Wood", maxStack: 10, category: "resource" },
      { id: "stone", name: "Stone", maxStack: 10, category: "resource" },
      { id: "axe", name: "Axe", maxStack: 1, category: "tool" },
    ]);
    const recipes = new RecipeCatalog(items);
    recipes.register({
      id: "stone-axe",
      name: "Stone Axe",
      ingredients: [{ itemId: "wood", quantity: 3 }, { itemId: "stone", quantity: 2 }],
      outputs: [{ itemId: "axe", quantity: 1 }],
    });
    const inventory = new Inventory(items, { slotCapacity: 2 });
    const crafting = new CraftingService(recipes);

    inventory.add("wood", 5);
    inventory.add("stone", 5);

    expect(crafting.craft("stone-axe", inventory)).toEqual({
      success: false,
      reason: "inventory-full",
    });
    expect(inventory.count("wood")).toBe(5);
    expect(inventory.count("stone")).toBe(5);
    expect(inventory.count("axe")).toBe(0);
  });

  it("reports an unknown recipe", () => {
    const { inventory, crafting } = setup();
    expect(crafting.craft("missing", inventory)).toEqual({
      success: false,
      reason: "unknown-recipe",
    });
  });
});
