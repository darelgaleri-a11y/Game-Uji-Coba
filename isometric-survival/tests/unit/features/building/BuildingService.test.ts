import { describe, expect, it } from "vitest";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { ItemCatalog } from "../../../../src/features/inventory/domain/ItemCatalog";
import { BuildingService } from "../../../../src/features/building/application/BuildingService";

describe("BuildingService", () => {
  function setup(canPlace: boolean) {
    const items = new ItemCatalog([
      { id: "wood", name: "Wood", maxStack: 20, category: "resource" },
    ]);
    const inventory = new Inventory(items, { slotCapacity: 4 });
    const service = new BuildingService({ canPlace: () => canPlace });
    service.registerBlueprint({
      id: "campfire",
      name: "Campfire",
      materials: [{ itemId: "wood", quantity: 5 }],
      width: 1,
      height: 1,
    });
    return { inventory, service };
  }

  it("places a building and consumes required materials", () => {
    const { inventory, service } = setup(true);
    inventory.add("wood", 10);
    const result = service.build("campfire", { x: 4, y: 7 }, inventory);
    expect(result.success).toBe(true);
    expect(inventory.count("wood")).toBe(5);
    expect(service.getBuildings()).toHaveLength(1);
  });

  it("does not consume materials when placement is blocked", () => {
    const { inventory, service } = setup(false);
    inventory.add("wood", 10);
    expect(service.build("campfire", { x: 4, y: 7 }, inventory)).toEqual({
      success: false,
      reason: "blocked",
    });
    expect(inventory.count("wood")).toBe(10);
  });

  it("does not consume materials when materials are missing", () => {
    const { inventory, service } = setup(true);
    expect(service.build("campfire", { x: 0, y: 0 }, inventory)).toEqual({
      success: false,
      reason: "missing-materials",
    });
  });

  it("rejects unknown blueprints", () => {
    const { inventory, service } = setup(true);
    expect(service.build("unknown", { x: 0, y: 0 }, inventory).success).toBe(false);
  });
});
