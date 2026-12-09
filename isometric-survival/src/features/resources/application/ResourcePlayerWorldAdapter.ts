import type { PlayerWorldPort } from "../../player/application/PlayerPorts";
import type { PlayerPosition } from "../../player/domain/Player";
import type { PlayerInteractable } from "../../player/domain/PlayerInteractionSystem";
import type { PlayerCollisionPort } from "../../player/domain/PlayerMovementSystem";
import { ResourceGatheringService, type GatheringResult } from "./ResourceGatheringService";
import { ResourceNodeRegistry } from "../domain/ResourceNodeRegistry";

/** Bridges resource gathering to the PlayerController interaction contract. */
export class ResourcePlayerWorldAdapter implements PlayerWorldPort {
  private lastGatheringResult: GatheringResult | undefined;
  private readonly collision: PlayerCollisionPort;
  private readonly nodes: ResourceNodeRegistry;
  private readonly gathering: ResourceGatheringService;

  constructor(
    collision: PlayerCollisionPort,
    nodes: ResourceNodeRegistry,
    gathering: ResourceGatheringService,
  ) {
    this.collision = collision;
    this.nodes = nodes;
    this.gathering = gathering;
  }

  canOccupy(position: PlayerPosition, radius: number): boolean {
    return this.collision.canOccupy(position, radius);
  }

  getInteractablesInRange(position: PlayerPosition, radius: number): readonly PlayerInteractable[] {
    return this.nodes.getInRange(position, radius).map((node) => ({
      id: node.id,
      label: `${node.label} (${node.remaining})`,
      position: node.position,
    }));
  }

  interact(_playerId: string, targetId: string): boolean {
    this.lastGatheringResult = this.gathering.gather(targetId);
    return this.lastGatheringResult.status === "gathered";
  }

  takeLastGatheringResult(): GatheringResult | undefined {
    const result = this.lastGatheringResult;
    this.lastGatheringResult = undefined;
    return result;
  }
}
