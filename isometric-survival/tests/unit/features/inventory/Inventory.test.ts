import { describe, expect, it } from "vitest";
import { ItemCatalog } from "../../../../src/features/items/domain/ItemCatalog";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
describe("Inventory", () => {
  it("stacks items and respects max stack", () => {
    const inv = new Inventory(new ItemCatalog(), 3);
    expect(inv.addItem("wood", 120)).toBe(true);
    expect(inv.getSnapshot().slots).toEqual([{ itemId: "wood", quantity: 99 }, { itemId: "wood", quantity: 21 }]);
  });
  it("rejects additions without partial mutation when full", () => {
    const inv = new Inventory(new ItemCatalog(), 1);
    inv.addItem("stone_axe", 1);
    expect(inv.addItem("wood", 1)).toBe(false);
    expect(inv.getSnapshot().slots).toHaveLength(1);
  });
  it("removes across stacks and refuses insufficient quantity", () => {
    const inv = new Inventory(new ItemCatalog(), 3);
    inv.addItem("wood", 120);
    expect(inv.removeItem("wood", 100)).toBe(true);
    expect(inv.getQuantity("wood")).toBe(20);
    expect(inv.removeItem("wood", 21)).toBe(false);
  });
  it("applies consume-and-output atomically", () => {
    const inv = new Inventory(new ItemCatalog(), 3);
    inv.addItem("wood", 3); inv.addItem("stone", 2); inv.addItem("fiber", 1);
    expect(inv.applyTransaction([{ itemId: "wood", quantity: 3 }, { itemId: "stone", quantity: 2 }, { itemId: "fiber", quantity: 1 }], [{ itemId: "stone_axe", quantity: 1 }])).toBe(true);
    expect(inv.getQuantity("stone_axe")).toBe(1);
  });
});
