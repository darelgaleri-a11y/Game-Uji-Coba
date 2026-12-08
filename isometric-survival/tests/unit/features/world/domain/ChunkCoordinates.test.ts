import { describe, expect, it } from "vitest";
import {
  chunkKey,
  chunkToTileOrigin,
  getChunkNeighborhood,
  tileToChunk,
} from "../../../../../src/features/world/domain/ChunkCoordinates";

describe("ChunkCoordinates", () => {
  it("menghitung chunk dengan floor untuk koordinat positif dan negatif", () => {
    expect(tileToChunk(0, 15, 16)).toEqual({ x: 0, y: 0 });
    expect(tileToChunk(16, 16, 16)).toEqual({ x: 1, y: 1 });
    expect(tileToChunk(-1, -16, 16)).toEqual({ x: -1, y: -1 });
    expect(tileToChunk(-17, 2, 16)).toEqual({ x: -2, y: 0 });
  });

  it("menghitung origin tile sebuah chunk", () => {
    expect(chunkToTileOrigin(-2, 3, 16)).toEqual({
      x: -32,
      y: 48,
    });
  });

  it("menghasilkan 9 chunk untuk radius aktif 1", () => {
    const chunks = getChunkNeighborhood({ x: 0, y: 0 }, 1);

    expect(chunks).toHaveLength(9);
    expect(chunks).toContainEqual({ x: -1, y: -1 });
    expect(chunks).toContainEqual({ x: 1, y: 1 });
    expect(chunkKey(-1, 1)).toBe("-1,1");
  });
});
