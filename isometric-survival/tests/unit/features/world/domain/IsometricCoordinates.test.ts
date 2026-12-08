import { describe, expect, it } from "vitest";
import {
  tileToWorld,
  worldToTile,
} from "../../../../../src/features/world/domain/IsometricCoordinates";

const tileSize = {
  tileWidth: 64,
  tileHeight: 32,
};

describe("IsometricCoordinates", () => {
  it("mengubah koordinat tile sesuai rumus isometrik GDD", () => {
    expect(tileToWorld(1, 0, tileSize)).toEqual({ x: 32, y: 16 });
    expect(tileToWorld(0, 1, tileSize)).toEqual({ x: -32, y: 16 });
    expect(tileToWorld(1, 1, tileSize)).toEqual({ x: 0, y: 32 });
  });

  it("mengembalikan koordinat tile dari koordinat world", () => {
    const world = tileToWorld(12, 7, tileSize);

    expect(worldToTile(world.x, world.y, tileSize)).toEqual({
      x: 12,
      y: 7,
    });
  });

  it("mendukung koordinat negatif dan pecahan", () => {
    const world = tileToWorld(-3.5, 8.25, tileSize);
    const tile = worldToTile(world.x, world.y, tileSize);

    expect(tile.x).toBeCloseTo(-3.5);
    expect(tile.y).toBeCloseTo(8.25);
  });

  it("menolak ukuran tile yang tidak valid", () => {
    expect(() =>
      tileToWorld(0, 0, { tileWidth: 0, tileHeight: 32 }),
    ).toThrow();
  });
});
