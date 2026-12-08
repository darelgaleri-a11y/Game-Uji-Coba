export interface PlayerPosition {
  readonly x: number;
  readonly y: number;
}

export interface PlayerVector {
  readonly x: number;
  readonly y: number;
}

export type FacingDirection =
  | "up"
  | "up-right"
  | "right"
  | "down-right"
  | "down"
  | "down-left"
  | "left"
  | "up-left";

export type PlayerMotion = "idle" | "walking";

export interface PlayerDefinition {
  readonly id: string;
  readonly spawn: PlayerPosition;
  readonly movementSpeed: number;
  readonly collisionRadius: number;
  readonly interactionRadius: number;
}

export interface PlayerSnapshot {
  readonly id: string;
  readonly position: PlayerPosition;
  readonly velocity: PlayerVector;
  readonly facing: FacingDirection;
  readonly motion: PlayerMotion;
}

export interface PlayerAnimationState {
  readonly facing: FacingDirection;
  readonly motion: PlayerMotion;
}

function assertFinite(value: number, field: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`Player ${field} harus berupa angka finite.`);
  }
}

/**
 * Domain entity untuk satu pemain.
 * Class ini tidak bergantung pada Phaser atau API browser.
 */
export class Player {
  readonly id: string;
  readonly movementSpeed: number;
  readonly collisionRadius: number;
  readonly interactionRadius: number;

  private currentPosition: PlayerPosition;
  private currentVelocity: PlayerVector = { x: 0, y: 0 };
  private currentFacing: FacingDirection = "down";
  private currentMotion: PlayerMotion = "idle";

  constructor(definition: PlayerDefinition) {
    if (definition.id.trim().length === 0) {
      throw new Error("Player id tidak boleh kosong.");
    }

    assertFinite(definition.spawn.x, "spawn.x");
    assertFinite(definition.spawn.y, "spawn.y");
    assertFinite(definition.movementSpeed, "movementSpeed");
    assertFinite(definition.collisionRadius, "collisionRadius");
    assertFinite(definition.interactionRadius, "interactionRadius");

    if (definition.movementSpeed <= 0) {
      throw new Error("Player movementSpeed harus lebih besar dari 0.");
    }

    if (definition.collisionRadius < 0) {
      throw new Error("Player collisionRadius tidak boleh negatif.");
    }

    if (definition.interactionRadius < 0) {
      throw new Error("Player interactionRadius tidak boleh negatif.");
    }

    this.id = definition.id;
    this.movementSpeed = definition.movementSpeed;
    this.collisionRadius = definition.collisionRadius;
    this.interactionRadius = definition.interactionRadius;
    this.currentPosition = {
      x: definition.spawn.x,
      y: definition.spawn.y,
    };
  }

  get snapshot(): PlayerSnapshot {
    return {
      id: this.id,
      position: {
        x: this.currentPosition.x,
        y: this.currentPosition.y,
      },
      velocity: {
        x: this.currentVelocity.x,
        y: this.currentVelocity.y,
      },
      facing: this.currentFacing,
      motion: this.currentMotion,
    };
  }

  updateKinematics(
    position: PlayerPosition,
    velocity: PlayerVector,
    animation: PlayerAnimationState,
  ): void {
    assertFinite(position.x, "position.x");
    assertFinite(position.y, "position.y");
    assertFinite(velocity.x, "velocity.x");
    assertFinite(velocity.y, "velocity.y");

    this.currentPosition = {
      x: position.x,
      y: position.y,
    };
    this.currentVelocity = {
      x: velocity.x,
      y: velocity.y,
    };
    this.currentFacing = animation.facing;
    this.currentMotion = animation.motion;
  }
}
