import { Player } from "../domain/Player";
import type {
  PlayerDefinition,
  PlayerSnapshot,
  PlayerVector,
} from "../domain/Player";
import { resolvePlayerAnimation } from "../domain/PlayerAnimationSystem";
import { movePlayer } from "../domain/PlayerMovementSystem";
import {
  tryPlayerInteraction,
  type PlayerInteractionResult,
} from "../domain/PlayerInteractionSystem";
import type {
  PlayerCoordinatePort,
  PlayerWorldPort,
} from "./PlayerPorts";

/**
 * Application service yang mengoordinasikan domain Player,
 * movement, collision, animation state, dan interaction.
 * Tidak memiliki ketergantungan pada Phaser.
 */
export class PlayerController {
  private readonly player: Player;
  private readonly world: PlayerWorldPort;
  private readonly coordinates: PlayerCoordinatePort;

  constructor(
    definition: PlayerDefinition,
    world: PlayerWorldPort,
    coordinates: PlayerCoordinatePort,
  ) {
    this.player = new Player(definition);
    this.world = world;
    this.coordinates = coordinates;
  }

  getSnapshot(): PlayerSnapshot {
    return this.player.snapshot;
  }

  update(
    screenInput: PlayerVector,
    deltaSeconds: number,
  ): PlayerSnapshot {
    const current = this.player.snapshot;

    const worldDirection = this.coordinates.toWorldDirection(screenInput);
    const movement = movePlayer(
      current.position,
      worldDirection,
      deltaSeconds,
      this.player.movementSpeed,
      this.player.collisionRadius,
      this.world,
    );

    const screenVelocity = this.coordinates.toScreenDirection(
      movement.velocity,
    );
    const animation = resolvePlayerAnimation(
      screenVelocity,
      current.facing,
    );

    this.player.updateKinematics(
      movement.position,
      movement.velocity,
      animation,
    );

    return this.player.snapshot;
  }

  interact(): PlayerInteractionResult {
    const current = this.player.snapshot;

    return tryPlayerInteraction(
      this.player.id,
      current.position,
      this.player.interactionRadius,
      this.world,
    );
  }
}
