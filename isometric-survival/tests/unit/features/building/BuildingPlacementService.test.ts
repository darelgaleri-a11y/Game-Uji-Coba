import { describe, expect, it } from "vitest";
import { ItemCatalog } from "../../../../src/features/items/domain/ItemCatalog";
import { Inventory } from "../../../../src/features/inventory/domain/Inventory";
import { BuildingPlacementService, type BuildingDefinition, type BuildingPlacementPort, type PlacedBuilding } from "../../../../src/features/building/application/BuildingPlacementService";
const campfire: BuildingDefinition = { id: "campfire", name: "Api unggun", footprintRadius: 0.5, ingredients: [{ itemId: "wood", quantity: 2 }] };
class FakeWorld implements BuildingPlacementPort {
  allowed = true; readonly placed: PlacedBuilding[] = [];
  canPlace(): boolean { return this.allowed; }
  place(building: PlacedBuilding): boolean { this.placed.push(building); return true; }
}
describe("BuildingPlacementService", () => {
  it("consumes material and places structure", () => {
    const inv = new Inventory(new ItemCatalog(), 3); inv.addItem("wood", 2);
    const world = new FakeWorld();
    expect(new BuildingPlacementService(inv, world).place(campfire, { x: 2, y: 3 }, "fire-1").status).toBe("placed");
    expect(inv.getQuantity("wood")).toBe(0); expect(world.placed).toHaveLength(1);
  });
  it("does not consume materials when placement is blocked", () => {
    const inv = new Inventory(new ItemCatalog(), 3); inv.addItem("wood", 2);
    const world = new FakeWorld(); world.allowed = false;
    expect(new BuildingPlacementService(inv, world).place(campfire, { x: 2, y: 3 }, "fire-1").status).toBe("blocked");
    expect(inv.getQuantity("wood")).toBe(2);
  });
});
