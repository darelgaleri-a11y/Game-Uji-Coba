import { describe, expect, it } from "vitest";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { ItemCatalog } from "../../../../src/features/inventory/domain/ItemCatalog";

function setup(capacity = 4) {
  const catalog = new ItemCatalog([
    { id: "wood", name: "Wood", maxStack: 10, category: "resource" },
    { id: "stone", name: "Stone", maxStack: 5, category: "resource" },
    { id: "wall", name: "Wall", maxStack: 10, category: "building" },
  ]);
  return { catalog, inventory: new Inventory(catalog, { slotCapacity: capacity }) };
}

describe("Inventory", () => {
  it("stacks items up to maxStack and creates another stack", () => {
    const { inventory } = setup();
    expect(inventory.add("wood", 15)).toBe(true);
    expect(inventory.getStacks()).toEqual([
      { itemId: "wood", quantity: 10 },
      { itemId: "wood", quantity: 5 },
    ]);
  });

  it("rejects an add that exceeds slot capacity without partial mutation", () => {
    const { inventory } = setup(1);
    expect(inventory.add("wood", 11)).toBe(false);
    expect(inventory.getStacks()).toEqual([]);
  });

  it("removes exact quantities across stacks", () => {
    const { inventory } = setup();
    inventory.add("wood", 15);
    expect(inventory.remove("wood", 12)).toBe(true);
    expect(inventory.count("wood")).toBe(3);
  });

  it("does not remove unavailable items", () => {
    const { inventory } = setup();
    expect(inventory.remove("wood", 1)).toBe(false);
    expect(inventory.usedSlots).toBe(0);
  });

  it("applies consume-and-produce atomically", () => {
    const { inventory } = setup(1);
    inventory.add("wood", 5);
    expect(inventory.applyTransaction(
      [{ itemId: "wood", quantity: 5 }],
      [{ itemId: "stone", quantity: 6 }],
    )).toBe(false);
    expect(inventory.count("wood")).toBe(5);
    expect(inventory.count("stone")).toBe(0);
  });

  it("rejects invalid quantities", () => {
    const { inventory } = setup();
    expect(() => inventory.add("wood", 0)).toThrow(RangeError);
    expect(() => inventory.add("wood", 1.5)).toThrow(RangeError);
  });

  it("rejects unknown item ids", () => {
    const { inventory } = setup();
    expect(() => inventory.add("unknown", 1)).toThrow();
  });
});
