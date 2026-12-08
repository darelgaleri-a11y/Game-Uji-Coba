import type { PlayerPosition } from "./Player";

export interface PlayerInteractable {
  readonly id: string;
  readonly label: string;
  readonly position: PlayerPosition;
}

export interface PlayerInteractionPort {
  getInteractablesInRange(
    position: PlayerPosition,
    radius: number,
  ): readonly PlayerInteractable[];

  interact(playerId: string, targetId: string): boolean;
}

export type PlayerInteractionResult =
  | {
      readonly status: "interacted";
      readonly target: PlayerInteractable;
    }
  | {
      readonly status: "rejected";
      readonly target: PlayerInteractable;
    }
  | {
      readonly status: "no-target";
    };

/**
 * Memilih target terdekat yang masih berada dalam interaction radius.
 * Validasi jarak tetap dilakukan di sini meskipun port sudah melakukan query.
 */
export function tryPlayerInteraction(
  playerId: string,
  position: PlayerPosition,
  radius: number,
  interaction: PlayerInteractionPort,
): PlayerInteractionResult {
  const candidates = interaction.getInteractablesInRange(
    position,
    radius,
  );

  const radiusSquared = radius * radius;
  let nearest: PlayerInteractable | undefined;
  let nearestDistanceSquared = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const deltaX = candidate.position.x - position.x;
    const deltaY = candidate.position.y - position.y;
    const distanceSquared = deltaX * deltaX + deltaY * deltaY;

    if (
      distanceSquared <= radiusSquared &&
      distanceSquared < nearestDistanceSquared
    ) {
      nearest = candidate;
      nearestDistanceSquared = distanceSquared;
    }
  }

  if (!nearest) {
    return { status: "no-target" };
  }

  return interaction.interact(playerId, nearest.id)
    ? { status: "interacted", target: nearest }
    : { status: "rejected", target: nearest };
}
