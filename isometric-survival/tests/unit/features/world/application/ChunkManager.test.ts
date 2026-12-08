import { describe, expect, it } from "vitest";
import { ChunkManager } from "../../../../../src/features/world/application/ChunkManager";
import { ChunkGenerator } from "../../../../../src/features/world/domain/ChunkGenerator";

describe("ChunkManager", () => {
  it("memuat 3 x 3 chunk di sekitar tile awal", () => {
    const manager = new ChunkManager(new ChunkGenerator("world-seed", 16));

    const update = manager.updateAroundTile(8, 8);

    expect(update.center).toEqual({ x: 0, y: 0 });
    expect(update.loaded).toHaveLength(9);
    expect(update.unloaded).toHaveLength(0);
    expect(manager.loadedChunkCount).toBe(9);
  });

  it("memuat dan melepas kolom chunk saat pusat bergeser", () => {
    const manager = new ChunkManager(new ChunkGenerator("world-seed", 16));

    manager.updateAroundTile(8, 8);
    const update = manager.updateAroundTile(24, 8);

    expect(update.center).toEqual({ x: 1, y: 0 });
    expect(update.loaded).toHaveLength(3);
    expect(update.unloaded).toHaveLength(3);
    expect(manager.loadedChunkCount).toBe(9);
    expect(manager.getChunk(-1, 0)).toBeUndefined();
    expect(manager.getChunk(2, 0)).toBeDefined();
  });

  it("dapat melepas seluruh chunk aktif", () => {
    const manager = new ChunkManager(new ChunkGenerator("world-seed", 16));

    manager.updateAroundTile(8, 8);

    expect(manager.unloadAll()).toHaveLength(9);
    expect(manager.loadedChunkCount).toBe(0);
  });

  it("menolak radius aktif yang tidak valid", () => {
    expect(
      () =>
        new ChunkManager(new ChunkGenerator("world-seed"), {
          activeRadius: -1,
        }),
    ).toThrow();
  });
});
