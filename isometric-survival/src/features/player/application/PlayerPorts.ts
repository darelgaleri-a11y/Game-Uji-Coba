import type { PlayerPosition, PlayerVector } from "../domain/Player";
import type { PlayerCollisionPort } from "../domain/PlayerMovementSystem";
import type { PlayerInteractionPort } from "../domain/PlayerInteractionSystem";

export interface PlayerWorldPort
  extends PlayerCollisionPort, PlayerInteractionPort {}

export interface PlayerCoordinatePort {
  toWorldDirection(screenDirection: PlayerVector): PlayerVector;
  toScreenDirection(worldDirection: PlayerVector): PlayerVector;
}

export interface ScreenPosition {
  readonly x: number;
  readonly y: number;
}

export interface PlayerProjectionPort {
  project(position: PlayerPosition): ScreenPosition;
}
