import type { WorldPoint } from "../domain/IsometricCoordinates";

export function calculateDepthFromFootPoint(
  footPoint: WorldPoint,
  layerOrder = 0,
): number {
  if (
    !Number.isFinite(footPoint.x) ||
    !Number.isFinite(footPoint.y) ||
    !Number.isFinite(layerOrder)
  ) {
    throw new Error("Foot point dan layer order harus berupa angka finite.");
  }

  // The foot Y coordinate is the primary depth key. layerOrder is only a
  // deterministic tie-breaker for objects sharing the same foot position.
  return footPoint.y + layerOrder * 0.0001;
}
