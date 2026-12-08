import type { ChunkCoordinate } from "./ChunkCoordinates";

export type TerrainTileId = 1 | 2 | 3 | 4;

export interface ChunkData extends ChunkCoordinate {
  readonly seed: string;
  readonly size: number;
  /** Rows are indexed by local Y; cells within a row are indexed by local X. */
  readonly tiles: readonly (readonly TerrainTileId[])[];
}
