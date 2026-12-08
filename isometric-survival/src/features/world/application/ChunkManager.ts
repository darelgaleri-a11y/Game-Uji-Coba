import {
  getChunkNeighborhood,
  tileToChunk,
  type ChunkCoordinate,
} from "../domain/ChunkCoordinates";
import type { ChunkData } from "../domain/ChunkData";
import { ChunkGenerator } from "../domain/ChunkGenerator";

export interface ChunkManagerOptions {
  readonly activeRadius?: number;
}

export interface ChunkManagerUpdate {
  readonly center: ChunkCoordinate;
  readonly loaded: readonly ChunkData[];
  readonly unloaded: readonly ChunkCoordinate[];
}

/**
 * Keeps only the chunk neighborhood around the supplied tile coordinate.
 * Generation is synchronous and deterministic; Phaser loading/rendering is
 * handled by the platform adapter.
 */
export class ChunkManager {
  private readonly generator: ChunkGenerator;
  private readonly activeRadius: number;
  private readonly loadedChunks = new Map<string, ChunkData>();

  constructor(
    generator: ChunkGenerator,
    options: ChunkManagerOptions = {},
  ) {
    this.generator = generator;
    this.activeRadius = options.activeRadius ?? 1;

    if (!Number.isInteger(this.activeRadius) || this.activeRadius < 0) {
      throw new Error("activeRadius harus berupa bilangan bulat non-negatif.");
    }
  }

  updateAroundTile(tileX: number, tileY: number): ChunkManagerUpdate {
    const center = tileToChunk(tileX, tileY, this.generator.chunkSize);
    const desiredChunks = getChunkNeighborhood(center, this.activeRadius);
    const desiredKeys = new Set(
      desiredChunks.map((chunk) => `${chunk.x},${chunk.y}`),
    );

    const unloaded: ChunkCoordinate[] = [];

    for (const chunk of this.loadedChunks.values()) {
      const key = `${chunk.x},${chunk.y}`;

      if (!desiredKeys.has(key)) {
        this.loadedChunks.delete(key);
        unloaded.push({ x: chunk.x, y: chunk.y });
      }
    }

    const loaded: ChunkData[] = [];

    for (const coordinate of desiredChunks) {
      const key = `${coordinate.x},${coordinate.y}`;

      if (this.loadedChunks.has(key)) {
        continue;
      }

      const chunk = this.generator.generate(coordinate.x, coordinate.y);

      this.loadedChunks.set(key, chunk);
      loaded.push(chunk);
    }

    return {
      center,
      loaded,
      unloaded,
    };
  }

  getChunk(chunkX: number, chunkY: number): ChunkData | undefined {
    return this.loadedChunks.get(`${chunkX},${chunkY}`);
  }

  getLoadedChunks(): readonly ChunkData[] {
    return [...this.loadedChunks.values()];
  }

  unloadAll(): readonly ChunkCoordinate[] {
    const unloaded = [...this.loadedChunks.values()].map((chunk) => ({
      x: chunk.x,
      y: chunk.y,
    }));

    this.loadedChunks.clear();

    return unloaded;
  }

  get loadedChunkCount(): number {
    return this.loadedChunks.size;
  }

  get activeChunkRadius(): number {
    return this.activeRadius;
  }
}
