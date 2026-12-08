import { describe, expect, it } from "vitest";
import { ItemCatalog } from "../../../../src/features/items/domain/ItemCatalog";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { CraftingService } from "../../../../src/features/crafting/application/CraftingService";
import { DEFAULT_RECIPES, RecipeCatalog } from "../../../../src/features/crafting/domain/RecipeCatalog";

describe("CraftingService", () => {
  it("crafts a stone axe and consumes exact ingredients", () => {
    const inv = new Inventory(new ItemCatalog(), 8);
    inv.addItem("wood", 3);
    inv.addItem("stone", 2);
    inv.addItem("fiber", 1);
    expect(new CraftingService(inv, new RecipeCatalog(DEFAULT_RECIPES)).craft("stone_axe").status).toBe("crafted");
    expect(inv.getQuantity("stone_axe")).toBe(1);
    expect(inv.getQuantity("wood")).toBe(0);
  });

  it("does not consume materials if ingredients are missing", () => {
    const inv = new Inventory(new ItemCatalog(), 8);
    inv.addItem("wood", 3);
    expect(new CraftingService(inv, new RecipeCatalog(DEFAULT_RECIPES)).craft("stone_axe").status).toBe("missing-ingredients");
    expect(inv.getQuantity("wood")).toBe(3);
  });

  it("does not consume ingredients if outputs cannot fit", () => {
    const inv = new Inventory(new ItemCatalog(), 2);
    inv.addItem("wood", 1);
    inv.addItem("berry", 1);
    const recipes = new RecipeCatalog([{
      id: "multi-output",
      name: "Multi output",
      ingredients: [{ itemId: "wood", quantity: 1 }],
      outputs: [
        { itemId: "stone", quantity: 1 },
        { itemId: "fiber", quantity: 1 },
        { itemId: "stone_axe", quantity: 1 },
      ],
      description: "Test output capacity.",
    }]);
    const result = new CraftingService(inv, recipes).craft("multi-output");
    expect(result.status).toBe("inventory-full");
    expect(inv.getQuantity("wood")).toBe(1);
  });
});
