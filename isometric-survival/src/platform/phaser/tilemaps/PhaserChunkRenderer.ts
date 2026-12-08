import Phaser from "phaser";
import { chunkKey } from "../../../features/world/domain/ChunkCoordinates";
import type { ChunkData } from "../../../features/world/domain/ChunkData";
import {
  tileToWorld,
  type TileSize,
} from "../../../features/world/domain/IsometricCoordinates";

const TERRAIN_TEXTURE_KEY = "world-terrain-atlas";
const TERRAIN_TILESET_NAME = "terrain";
const TERRAIN_VARIANT_COUNT = 4;

interface RenderedChunk {
  readonly cacheKey: string;
  readonly tilemap: Phaser.Tilemaps.Tilemap;
}

/**
 * Phaser adapter for generated world chunks. Each active chunk owns one
 * isometric TilemapLayer; unloading the chunk destroys its layer and cache
 * entry so inactive world data does not remain in Phaser memory.
 */
export class PhaserChunkRenderer {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: TileSize;
  private readonly renderedChunks = new Map<string, RenderedChunk>();
  private ownsTerrainTexture = false;
  private disposed = false;

  constructor(
    scene: Phaser.Scene,
    tileSize: TileSize,
  ) {
    this.scene = scene;
    this.tileSize = tileSize;

    if (!this.scene.textures.exists(TERRAIN_TEXTURE_KEY)) {
      this.createTerrainTexture();
      this.ownsTerrainTexture = true;
    }
  }

  renderChunk(chunk: ChunkData): void {
    this.assertActive();

    const key = chunkKey(chunk.x, chunk.y);

    if (this.renderedChunks.has(key)) {
      return;
    }

    if (
      chunk.size <= 0 ||
      chunk.tiles.length !== chunk.size ||
      chunk.tiles.some((row) => row.length !== chunk.size)
    ) {
      throw new Error("Dimensi data tile tidak konsisten dengan ukuran chunk.");
    }

    const cacheKey = `world_chunk_${chunk.x}_${chunk.y}`;
    const mapData = {
      width: chunk.size,
      height: chunk.size,
      orientation: "isometric",
      renderorder: "right-down",
      tilewidth: this.tileSize.tileWidth,
      tileheight: this.tileSize.tileHeight,
      tilesets: [
        {
          columns: TERRAIN_VARIANT_COUNT,
          margin: 0,
          spacing: 0,
          tilewidth: this.tileSize.tileWidth,
          tileheight: this.tileSize.tileHeight,
          tilecount: TERRAIN_VARIANT_COUNT,
          firstgid: 1,
          image: `${TERRAIN_TEXTURE_KEY}.png`,
          name: TERRAIN_TILESET_NAME,
          imagewidth: this.tileSize.tileWidth * TERRAIN_VARIANT_COUNT,
          imageheight: this.tileSize.tileHeight,
        },
      ],
      layers: [
        {
          data: chunk.tiles.flatMap((row) => [...row]),
          height: chunk.size,
          width: chunk.size,
          name: "Ground",
          opacity: 1,
          type: "tilelayer",
          visible: true,
          x: 0,
          y: 0,
        },
      ],
    };

    this.scene.cache.tilemap.add(cacheKey, {
      format: 1,
      data: mapData,
    });

    let tilemap: Phaser.Tilemaps.Tilemap | undefined;

    try {
      tilemap = this.scene.make.tilemap({ key: cacheKey });

      const tileset = tilemap.addTilesetImage(
        TERRAIN_TILESET_NAME,
        TERRAIN_TEXTURE_KEY,
        this.tileSize.tileWidth,
        this.tileSize.tileHeight,
        0,
        0,
      );

      if (!tileset) {
        throw new Error("Phaser gagal menghubungkan terrain tileset.");
      }

      const origin = tileToWorld(
        chunk.x * chunk.size,
        chunk.y * chunk.size,
        this.tileSize,
      );

      const layer = tilemap.createLayer(
        "Ground",
        tileset,
        origin.x,
        origin.y,
      );

      if (!layer) {
        throw new Error(`Phaser gagal membuat layer chunk ${key}.`);
      }

      layer.setDepth(0);

      this.renderedChunks.set(key, {
        cacheKey,
        tilemap,
      });
    } catch (error) {
      tilemap?.destroy();
      this.scene.cache.tilemap.remove(cacheKey);
      throw error;
    }
  }

  unloadChunk(chunkX: number, chunkY: number): boolean {
    const key = chunkKey(chunkX, chunkY);
    const rendered = this.renderedChunks.get(key);

    if (!rendered) {
      return false;
    }

    rendered.tilemap.destroy();
    this.scene.cache.tilemap.remove(rendered.cacheKey);
    this.renderedChunks.delete(key);

    return true;
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    for (const key of [...this.renderedChunks.keys()]) {
      const [chunkX, chunkY] = key.split(",").map(Number);

      if (chunkX !== undefined && chunkY !== undefined) {
        this.unloadChunk(chunkX, chunkY);
      }
    }

    if (
      this.ownsTerrainTexture &&
      this.scene.textures.exists(TERRAIN_TEXTURE_KEY)
    ) {
      this.scene.textures.remove(TERRAIN_TEXTURE_KEY);
    }

    this.disposed = true;
  }

  get renderedChunkCount(): number {
    return this.renderedChunks.size;
  }

  private createTerrainTexture(): void {
    const width = this.tileSize.tileWidth * TERRAIN_VARIANT_COUNT;
    const height = this.tileSize.tileHeight;
    const graphics = this.scene.add.graphics();

    const colors = [
      0x527c45,
      0x638b4c,
      0x78965a,
      0x9b9560,
    ];

    for (let index = 0; index < TERRAIN_VARIANT_COUNT; index += 1) {
      const offsetX = index * this.tileSize.tileWidth;
      const halfWidth = this.tileSize.tileWidth / 2;
      const halfHeight = this.tileSize.tileHeight / 2;

      graphics.fillStyle(colors[index] ?? 0x527c45, 1);
      graphics.lineStyle(1, 0x29432b, 0.45);
      graphics.beginPath();
      graphics.moveTo(offsetX + halfWidth, 0);
      graphics.lineTo(offsetX + this.tileSize.tileWidth, halfHeight);
      graphics.lineTo(offsetX + halfWidth, this.tileSize.tileHeight);
      graphics.lineTo(offsetX, halfHeight);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
    }

    graphics.generateTexture(TERRAIN_TEXTURE_KEY, width, height);
    graphics.destroy();
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("PhaserChunkRenderer sudah di-dispose.");
    }
  }
}
