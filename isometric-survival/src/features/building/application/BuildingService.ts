import type { Inventory } from "../../inventory/domain/Inventory";
import type { BuildingBlueprint, PlacedBuilding, TilePosition } from "../domain/BuildingBlueprint";

export interface BuildingPlacementPort {
  canPlace(position: TilePosition, width: number, height: number): boolean;
}

export type BuildResult =
  | { readonly success: true; readonly building: PlacedBuilding }
  | { readonly success: false; readonly reason: "unknown-blueprint" | "missing-materials" | "blocked" | "inventory-full" };

export class BuildingService {
  private readonly blueprints = new Map<string, BuildingBlueprint>();
  private readonly buildings = new Map<string, PlacedBuilding>();
  private nextBuildingNumber = 1;

  private readonly placement: BuildingPlacementPort;

constructor(placement: BuildingPlacementPort) {
  this.placement = placement;
}

  registerBlueprint(blueprint: BuildingBlueprint): void {
    if (!blueprint.id.trim() || !blueprint.name.trim()) throw new Error("Blueprint id dan name wajib diisi.");
    if (!Number.isInteger(blueprint.width) || blueprint.width < 1 ||
        !Number.isInteger(blueprint.height) || blueprint.height < 1) {
      throw new RangeError("Ukuran blueprint harus bilangan bulat positif.");
    }
    if (blueprint.materials.length === 0) throw new Error("Blueprint harus membutuhkan material.");
    for (const material of blueprint.materials) {
      if (!material.itemId.trim() || !Number.isSafeInteger(material.quantity) || material.quantity <= 0) {
        throw new RangeError("Material blueprint tidak valid.");
      }
    }
    if (this.blueprints.has(blueprint.id)) throw new Error(`Blueprint '${blueprint.id}' sudah terdaftar.`);
    this.blueprints.set(blueprint.id, Object.freeze({
      ...blueprint,
      materials: blueprint.materials.map((entry) => ({ ...entry })),
    }));
  }

  build(blueprintId: string, position: TilePosition, inventory: Inventory): BuildResult {
    const blueprint = this.blueprints.get(blueprintId);
    if (!blueprint) return { success: false, reason: "unknown-blueprint" };

    if (!inventory.has(blueprint.materials)) {
      return { success: false, reason: "missing-materials" };
    }
    if (!this.placement.canPlace(position, blueprint.width, blueprint.height)) {
      return { success: false, reason: "blocked" };
    }
    if (!inventory.applyTransaction(blueprint.materials, [])) {
      return { success: false, reason: "inventory-full" };
    }

    const building: PlacedBuilding = {
      id: `building-${this.nextBuildingNumber}`,
      blueprintId,
      position: { ...position },
      width: blueprint.width,
      height: blueprint.height,
    };
    this.nextBuildingNumber += 1;
    this.buildings.set(building.id, building);
    return { success: true, building };
  }

  getBuildings(): readonly PlacedBuilding[] {
    return [...this.buildings.values()].map((building) => ({
      ...building,
      position: { ...building.position },
    }));
  }
}
