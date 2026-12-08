import { describe, expect, it, vi } from "vitest";
import { PlayerController } from "../../../../src/features/player/application/PlayerController";
import type {
  PlayerCoordinatePort,
  PlayerWorldPort,
} from "../../../../src/features/player/application/PlayerPorts";

const identityCoordinates: PlayerCoordinatePort = {
  toWorldDirection: (direction) => direction,
  toScreenDirection: (direction) => direction,
};

describe("PlayerController", () => {
  it("menghubungkan movement dan animation state", () => {
    const world: PlayerWorldPort = {
      canOccupy: () => true,
      getInteractablesInRange: () => [],
      interact: vi.fn(() => true),
    };

    const controller = new PlayerController(
      {
        id: "player-1",
        spawn: { x: 2, y: 2 },
        movementSpeed: 4,
        collisionRadius: 0.2,
        interactionRadius: 1.5,
      },
      world,
      identityCoordinates,
    );

    const state = controller.update({ x: 1, y: 0 }, 0.1);

    expect(state.position.x).toBeCloseTo(2.4);
    expect(state.position.y).toBeCloseTo(2);
    expect(state.motion).toBe("walking");
  });

  it("menjalankan interaksi melalui world port", () => {
    const interact = vi.fn(() => true);
    const world: PlayerWorldPort = {
      canOccupy: () => true,
      getInteractablesInRange: () => [
        {
          id: "campfire",
          label: "Api unggun",
          position: { x: 2.5, y: 2 },
        },
      ],
      interact,
    };

    const controller = new PlayerController(
      {
        id: "player-1",
        spawn: { x: 2, y: 2 },
        movementSpeed: 4,
        collisionRadius: 0.2,
        interactionRadius: 1,
      },
      world,
      identityCoordinates,
    );

    const result = controller.interact();

    expect(result.status).toBe("interacted");
    expect(interact).toHaveBeenCalledWith("player-1", "campfire");
  });
});
