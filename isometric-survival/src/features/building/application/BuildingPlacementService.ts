import { Inventory } from "../../inventory/domain/Inventory";
import type { PlayerPosition } from "../../player/domain/Player";
import type { InventoryChange } from "../../inventory/domain/Inventory";
export interface BuildingDefinition {
  readonly id: string; readonly name: string; readonly footprintRadius: number;
  readonly ingredients: readonly InventoryChange[];
}
export interface PlacedBuilding { readonly id: string; readonly definitionId: string; readonly position: PlayerPosition; }
export interface BuildingPlacementPort {
  canPlace(definition: BuildingDefinition, position: PlayerPosition): boolean;
  place(building: PlacedBuilding): boolean;
}
export type BuildingResult =
  | { readonly status: "placed"; readonly building: PlacedBuilding }
  | { readonly status: "blocked" | "missing-materials" | "placement-failed" };
export class BuildingPlacementService {
  private readonly inventory: Inventory;
  private readonly world: BuildingPlacementPort;

  constructor(inventory: Inventory, world: BuildingPlacementPort) {
    this.inventory = inventory;
    this.world = world;
  }

  place(definition: BuildingDefinition, position: PlayerPosition, id: string): BuildingResult {
    if (!this.world.canPlace(definition, position)) return { status: "blocked" };
    const building: PlacedBuilding = { id, definitionId: definition.id, position: { ...position } };
    if (!this.inventory.applyTransaction(definition.ingredients, [])) return { status: "missing-materials" };
    if (!this.world.place(building)) {
      if (!this.inventory.applyTransaction([], definition.ingredients)) throw new Error("Refund material gagal.");
      return { status: "placement-failed" };
    }
    return { status: "placed", building };
  }
}
