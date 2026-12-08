import type { TileSize } from "./IsometricCoordinates";

export interface WorldConfig {
  readonly tileSize: TileSize;
  readonly chunkSize: number;
  readonly activeChunkRadius: number;
  readonly seed: string;
}

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  tileSize: {
    tileWidth: 64,
    tileHeight: 32,
  },
  chunkSize: 16,
  activeChunkRadius: 1,
  seed: "isometric-survival-world-v1",
};
