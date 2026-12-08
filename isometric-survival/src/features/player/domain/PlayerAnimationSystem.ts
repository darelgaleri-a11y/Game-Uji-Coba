import type {
  FacingDirection,
  PlayerAnimationState,
  PlayerVector,
} from "./Player";

const SCREEN_DIRECTIONS: readonly FacingDirection[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];

const MOVEMENT_EPSILON = 0.0001;

/**
 * Menurunkan state animasi dari velocity yang sudah diproyeksikan
 * ke ruang layar oleh coordinate adapter.
 */
export function resolvePlayerAnimation(
  screenVelocity: PlayerVector,
  previousFacing: FacingDirection,
): PlayerAnimationState {
  if (
    !Number.isFinite(screenVelocity.x) ||
    !Number.isFinite(screenVelocity.y)
  ) {
    return {
      motion: "idle",
      facing: previousFacing,
    };
  }

  const speed = Math.hypot(screenVelocity.x, screenVelocity.y);

  if (speed <= MOVEMENT_EPSILON) {
    return {
      motion: "idle",
      facing: previousFacing,
    };
  }

  const angle = Math.atan2(screenVelocity.y, screenVelocity.x);
  const sector = Math.round(angle / (Math.PI / 4));
  const index = ((sector % 8) + 8) % 8;

  return {
    motion: "walking",
    facing: SCREEN_DIRECTIONS[index] ?? previousFacing,
  };
}
