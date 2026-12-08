import type { ItemAmount } from "../../inventory/domain/Inventory";

export interface BuildingBlueprint {
  readonly id: string;
  readonly name: string;
  readonly materials: readonly ItemAmount[];
  readonly width: number;
  readonly height: number;
}

export interface TilePosition {
  readonly x: number;
  readonly y: number;
}

export interface PlacedBuilding {
  readonly id: string;
  readonly blueprintId: string;
  readonly position: TilePosition;
  readonly width: number;
  readonly height: number;
}
