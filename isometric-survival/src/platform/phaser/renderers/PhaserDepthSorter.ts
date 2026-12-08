import { calculateDepthFromFootPoint } from "../../../features/world/presentation/DepthSorting";
import type { WorldPoint } from "../../../features/world/domain/IsometricCoordinates";

export interface DepthSortableGameObject {
  setDepth(depth: number): unknown;
}

export function applyFootDepth<T extends DepthSortableGameObject>(
  gameObject: T,
  footPoint: WorldPoint,
  layerOrder = 0,
): T {
  gameObject.setDepth(calculateDepthFromFootPoint(footPoint, layerOrder));

  return gameObject;
}
