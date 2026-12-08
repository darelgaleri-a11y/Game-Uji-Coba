import type { PlayerPosition, PlayerVector } from "./Player";

export interface PlayerCollisionPort {
  canOccupy(position: PlayerPosition, radius: number): boolean;
}

export interface PlayerMovementResult {
  readonly position: PlayerPosition;
  readonly velocity: PlayerVector;
}

const MAX_FRAME_DELTA_SECONDS = 0.1;
const MOVEMENT_EPSILON = 0.000001;

function normalize(vector: PlayerVector): PlayerVector {
  if (!Number.isFinite(vector.x) || !Number.isFinite(vector.y)) {
    return { x: 0, y: 0 };
  }

  const magnitude = Math.hypot(vector.x, vector.y);

  if (magnitude <= MOVEMENT_EPSILON) {
    return { x: 0, y: 0 };
  }

  return {
    x: vector.x / magnitude,
    y: vector.y / magnitude,
  };
}

/**
 * Menggerakkan pemain dalam unit tile kontinu.
 * Collision diuji per sumbu agar pemain masih dapat sliding
 * sepanjang dinding ketika salah satu sumbu terhalang.
 */
export function movePlayer(
  position: PlayerPosition,
  worldDirection: PlayerVector,
  deltaSeconds: number,
  movementSpeed: number,
  collisionRadius: number,
  collision: PlayerCollisionPort,
): PlayerMovementResult {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return {
      position: { x: position.x, y: position.y },
      velocity: { x: 0, y: 0 },
    };
  }

  const safeDelta = Math.min(deltaSeconds, MAX_FRAME_DELTA_SECONDS);
  const direction = normalize(worldDirection);

  if (
    Math.abs(direction.x) <= MOVEMENT_EPSILON &&
    Math.abs(direction.y) <= MOVEMENT_EPSILON
  ) {
    return {
      position: { x: position.x, y: position.y },
      velocity: { x: 0, y: 0 },
    };
  }

  const deltaX = direction.x * movementSpeed * safeDelta;
  const deltaY = direction.y * movementSpeed * safeDelta;

  let nextX = position.x;
  let nextY = position.y;

  if (
    Math.abs(deltaX) > MOVEMENT_EPSILON &&
    collision.canOccupy(
      { x: nextX + deltaX, y: nextY },
      collisionRadius,
    )
  ) {
    nextX += deltaX;
  }

  if (
    Math.abs(deltaY) > MOVEMENT_EPSILON &&
    collision.canOccupy(
      { x: nextX, y: nextY + deltaY },
      collisionRadius,
    )
  ) {
    nextY += deltaY;
  }

  const movedX = nextX - position.x;
  const movedY = nextY - position.y;

  return {
    position: {
      x: nextX,
      y: nextY,
    },
    velocity: {
      x: movedX / safeDelta,
      y: movedY / safeDelta,
    },
  };
}
