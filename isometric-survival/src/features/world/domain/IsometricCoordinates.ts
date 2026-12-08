export interface TileSize {
  readonly tileWidth: number;
  readonly tileHeight: number;
}

export interface TileCoordinate {
  readonly x: number;
  readonly y: number;
}

export interface WorldPoint {
  readonly x: number;
  readonly y: number;
}

function assertValidTileSize(tileSize: TileSize): void {
  if (
    !Number.isFinite(tileSize.tileWidth) ||
    !Number.isFinite(tileSize.tileHeight) ||
    tileSize.tileWidth <= 0 ||
    tileSize.tileHeight <= 0
  ) {
    throw new Error("Ukuran tile harus berupa angka positif dan finite.");
  }
}

export function tileToWorld(
  tileX: number,
  tileY: number,
  tileSize: TileSize,
): WorldPoint {
  assertValidTileSize(tileSize);

  if (!Number.isFinite(tileX) || !Number.isFinite(tileY)) {
    throw new Error("Koordinat tile harus berupa angka finite.");
  }

  return {
    x: (tileX - tileY) * (tileSize.tileWidth / 2),
    y: (tileX + tileY) * (tileSize.tileHeight / 2),
  };
}

export function worldToTile(
  worldX: number,
  worldY: number,
  tileSize: TileSize,
): TileCoordinate {
  assertValidTileSize(tileSize);

  if (!Number.isFinite(worldX) || !Number.isFinite(worldY)) {
    throw new Error("Koordinat world harus berupa angka finite.");
  }

  const horizontal = worldX / (tileSize.tileWidth / 2);
  const vertical = worldY / (tileSize.tileHeight / 2);

  return {
    x: (horizontal + vertical) / 2,
    y: (vertical - horizontal) / 2,
  };
}
