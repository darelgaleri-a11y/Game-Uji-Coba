import type { TileCoordinate } from "./IsometricCoordinates";

export interface ChunkCoordinate {
  readonly x: number;
  readonly y: number;
}

export function chunkKey(chunkX: number, chunkY: number): string {
  if (!Number.isInteger(chunkX) || !Number.isInteger(chunkY)) {
    throw new Error("Koordinat chunk harus berupa bilangan bulat.");
  }

  return `${chunkX},${chunkY}`;
}

export function tileToChunk(
  tileX: number,
  tileY: number,
  chunkSize: number,
): ChunkCoordinate {
  if (
    !Number.isFinite(tileX) ||
    !Number.isFinite(tileY) ||
    !Number.isInteger(chunkSize) ||
    chunkSize <= 0
  ) {
    throw new Error("Koordinat tile harus finite dan chunkSize harus positif.");
  }

  return {
    x: Math.floor(tileX / chunkSize),
    y: Math.floor(tileY / chunkSize),
  };
}

export function chunkToTileOrigin(
  chunkX: number,
  chunkY: number,
  chunkSize: number,
): TileCoordinate {
  if (
    !Number.isInteger(chunkX) ||
    !Number.isInteger(chunkY) ||
    !Number.isInteger(chunkSize) ||
    chunkSize <= 0
  ) {
    throw new Error("Koordinat chunk dan chunkSize harus berupa bilangan bulat valid.");
  }

  return {
    x: chunkX * chunkSize,
    y: chunkY * chunkSize,
  };
}

export function getChunkNeighborhood(
  center: ChunkCoordinate,
  radius: number,
): ChunkCoordinate[] {
  if (!Number.isInteger(radius) || radius < 0) {
    throw new Error("Radius chunk harus berupa bilangan bulat non-negatif.");
  }

  const chunks: ChunkCoordinate[] = [];

  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      chunks.push({ x, y });
    }
  }

  return chunks;
}
