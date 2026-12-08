import { describe, expect, it } from "vitest";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { ItemCatalog } from "../../../../src/features/inventory/domain/ItemCatalog";
import { ResourceGatheringService } from "../../../../src/features/resources/application/ResourceGatheringService";
import { ResourceNode } from "../../../../src/features/resources/domain/ResourceNode";

function setup(capacity = 3) {
  const catalog = new ItemCatalog([
    { id: "wood", name: "Wood", maxStack: 10, category: "resource" },
  ]);
  const inventory = new Inventory(catalog, { slotCapacity: capacity });
  const service = new ResourceGatheringService();
  service.register(new ResourceNode({
    id: "tree-1",
    resourceType: "tree",
    totalGatherable: 3,
    drops: [{ itemId: "wood", quantity: 2 }],
  }));
  return { inventory, service };
}

describe("ResourceGatheringService", () => {
  it("adds drops and reduces node yield", () => {
    const { inventory, service } = setup();
    expect(service.gather("tree-1", inventory)).toEqual({ success: true, gathered: 1 });
    expect(inventory.count("wood")).toBe(2);
    expect(service.getNode("tree-1")?.snapshot.remaining).toBe(2);
  });

  it("does not consume node yield when inventory is full", () => {
    const { inventory, service } = setup(0 + 1);
    inventory.add("wood", 10);
    expect(service.gather("tree-1", inventory)).toEqual({
      success: false,
      reason: "inventory-full",
    });
    expect(service.getNode("tree-1")?.snapshot.remaining).toBe(3);
  });

  it("reports unknown and depleted nodes", () => {
    const { inventory, service } = setup();
    expect(service.gather("missing", inventory)).toEqual({
      success: false,
      reason: "unknown-node",
    });
    service.gather("tree-1", inventory, 3);
    expect(service.gather("tree-1", inventory)).toEqual({
      success: false,
      reason: "depleted",
    });
  });
});
