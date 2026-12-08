import { describe, expect, it } from "vitest";
import { ItemCatalog } from "../../../../src/features/items/domain/ItemCatalog";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { ResourceNodeRegistry } from "../../../../src/features/resources/domain/ResourceNodeRegistry";
import { ResourceGatheringService } from "../../../../src/features/resources/application/ResourceGatheringService";
describe("Resource gathering", () => {
  it("adds gathered quantity and depletes nodes", () => {
    const nodes = new ResourceNodeRegistry([{ id: "tree", label: "Pohon", resourceItemId: "wood", quantityPerGather: 2, remainingQuantity: 3, position: { x: 1, y: 1 } }]);
    const inv = new Inventory(new ItemCatalog(), 4);
    const service = new ResourceGatheringService(nodes, inv);
    expect(service.gather("tree")).toEqual({ status: "gathered", itemId: "wood", quantity: 2 });
    expect(service.gather("tree")).toEqual({ status: "gathered", itemId: "wood", quantity: 1 });
    expect(service.gather("tree").status).toBe("depleted");
    expect(inv.getQuantity("wood")).toBe(3);
  });
  it("does not consume node if inventory has no room", () => {
    const nodes = new ResourceNodeRegistry([{ id: "tree", label: "Pohon", resourceItemId: "wood", quantityPerGather: 2, remainingQuantity: 2, position: { x: 1, y: 1 } }]);
    const inv = new Inventory(new ItemCatalog(), 1); inv.addItem("stone_axe", 1);
    expect(new ResourceGatheringService(nodes, inv).gather("tree").status).toBe("inventory-full");
    expect(nodes.get("tree")?.remaining).toBe(2);
  });
});
