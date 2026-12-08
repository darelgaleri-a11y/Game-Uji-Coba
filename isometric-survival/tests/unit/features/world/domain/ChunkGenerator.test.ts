import { describe, expect, it } from "vitest";
import { ChunkGenerator } from "../../../../../src/features/world/domain/ChunkGenerator";

describe("ChunkGenerator", () => {
  it("menghasilkan chunk deterministik untuk seed dan koordinat yang sama", () => {
    const first = new ChunkGenerator("test-world").generate(2, -1);
    const second = new ChunkGenerator("test-world").generate(2, -1);

    expect(first).toEqual(second);
  });

  it("menghasilkan ukuran dan tile ID yang valid", () => {
    const chunk = new ChunkGenerator("test-world", 16).generate(0, 0);

    expect(chunk.tiles).toHaveLength(16);

    for (const row of chunk.tiles) {
      expect(row).toHaveLength(16);

      for (const tileId of row) {
        expect([1, 2, 3, 4]).toContain(tileId);
      }
    }
  });

  it("menghasilkan terrain berbeda untuk seed berbeda", () => {
    const first = new ChunkGenerator("seed-a").generate(0, 0);
    const second = new ChunkGenerator("seed-b").generate(0, 0);

    expect(first.tiles).not.toEqual(second.tiles);
  });

  it("menolak seed kosong dan ukuran chunk tidak valid", () => {
    expect(() => new ChunkGenerator("  ")).toThrow();
    expect(() => new ChunkGenerator("valid", 0)).toThrow();
  });
});
