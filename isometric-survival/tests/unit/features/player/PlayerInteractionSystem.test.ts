import { describe, expect, it, vi } from "vitest";
import {
  tryPlayerInteraction,
  type PlayerInteractionPort,
} from "../../../../src/features/player/domain/PlayerInteractionSystem";

describe("PlayerInteractionSystem", () => {
  it("memilih target terdekat dalam jangkauan", () => {
    const interact = vi.fn(() => true);
    const port: PlayerInteractionPort = {
      getInteractablesInRange: () => [
        {
          id: "far",
          label: "Objek jauh",
          position: { x: 1.2, y: 0 },
        },
        {
          id: "near",
          label: "Objek dekat",
          position: { x: 0.5, y: 0 },
        },
      ],
      interact,
    };

    const result = tryPlayerInteraction(
      "player-1",
      { x: 0, y: 0 },
      1.5,
      port,
    );

    expect(result.status).toBe("interacted");
    expect(interact).toHaveBeenCalledWith("player-1", "near");
  });

  it("mengembalikan no-target jika tidak ada objek yang dekat", () => {
    const port: PlayerInteractionPort = {
      getInteractablesInRange: () => [],
      interact: vi.fn(() => true),
    };

    const result = tryPlayerInteraction(
      "player-1",
      { x: 0, y: 0 },
      1,
      port,
    );

    expect(result).toEqual({ status: "no-target" });
  });

  it("mengembalikan rejected jika world menolak interaksi", () => {
    const port: PlayerInteractionPort = {
      getInteractablesInRange: () => [
        {
          id: "locked-door",
          label: "Pintu terkunci",
          position: { x: 0.5, y: 0 },
        },
      ],
      interact: () => false,
    };

    const result = tryPlayerInteraction(
      "player-1",
      { x: 0, y: 0 },
      1,
      port,
    );

    expect(result.status).toBe("rejected");
  });
});
