import type { ChunkData, TerrainTileId } from "./ChunkData";

function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
}

function hashTile(seedHash: number, tileX: number, tileY: number): number {
  let hash =
    seedHash ^
    Math.imul(tileX, 0x9e3779b1) ^
    Math.imul(tileY, 0x85ebca6b);

  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);

  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * Generates deterministic terrain. A tile is derived from the seed and its
 * global tile coordinate, so regenerating an unloaded chunk produces the
 * same terrain without retaining the full world in memory.
 */
export class ChunkGenerator {
  readonly chunkSize: number;

  private readonly seed: string;
  private readonly seedHash: number;

  constructor(seed: string, chunkSize = 16) {
    if (seed.trim().length === 0) {
      throw new Error("World seed tidak boleh kosong.");
    }

    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
      throw new Error("Ukuran chunk harus berupa bilangan bulat positif.");
    }

    this.seed = seed;
    this.seedHash = hashSeed(seed);
    this.chunkSize = chunkSize;
  }

  generate(chunkX: number, chunkY: number): ChunkData {
    if (!Number.isInteger(chunkX) || !Number.isInteger(chunkY)) {
      throw new Error("Koordinat chunk harus berupa bilangan bulat.");
    }

    const originX = chunkX * this.chunkSize;
    const originY = chunkY * this.chunkSize;
    const tiles: TerrainTileId[][] = [];

    for (let localY = 0; localY < this.chunkSize; localY += 1) {
      const row: TerrainTileId[] = [];

      for (let localX = 0; localX < this.chunkSize; localX += 1) {
        const globalX = originX + localX;
        const globalY = originY + localY;
        const tileHash = hashTile(this.seedHash, globalX, globalY);

        row.push((1 + (tileHash % 4)) as TerrainTileId);
      }

      tiles.push(row);
    }

    return {
      x: chunkX,
      y: chunkY,
      seed: this.seed,
      size: this.chunkSize,
      tiles,
    };
  }
}
