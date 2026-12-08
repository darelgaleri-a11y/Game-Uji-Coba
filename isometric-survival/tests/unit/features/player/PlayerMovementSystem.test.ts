import { describe, expect, it } from "vitest";
import {
  movePlayer,
  type PlayerCollisionPort,
} from "../../../../src/features/player/domain/PlayerMovementSystem";

const openWorld: PlayerCollisionPort = {
  canOccupy: () => true,
};

describe("PlayerMovementSystem", () => {
  it("menormalkan gerakan diagonal agar kecepatan konsisten", () => {
    const result = movePlayer(
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      0.1,
      4,
      0.2,
      openWorld,
    );

    expect(Math.hypot(
      result.position.x,
      result.position.y,
    )).toBeCloseTo(0.4);
  });

  it("membatasi delta frame besar untuk mencegah teleport", () => {
    const result = movePlayer(
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      10,
      4,
      0.2,
      openWorld,
    );

    expect(result.position.x).toBeCloseTo(0.4);
  });

  it("memungkinkan sliding ketika satu sumbu terhalang collision", () => {
    const collision: PlayerCollisionPort = {
      canOccupy: (position) => position.x >= 0,
    };

    const result = movePlayer(
      { x: 0, y: 0 },
      { x: -1, y: -1 },
      0.1,
      4,
      0.2,
      collision,
    );

    expect(result.position.x).toBeCloseTo(0);
    expect(result.position.y).toBeLessThan(0);
  });

  it("menghasilkan velocity nol ketika tidak ada input", () => {
    const result = movePlayer(
      { x: 3, y: 5 },
      { x: 0, y: 0 },
      0.016,
      4,
      0.2,
      openWorld,
    );

    expect(result.position).toEqual({ x: 3, y: 5 });
    expect(result.velocity).toEqual({ x: 0, y: 0 });
  });

  it("mengabaikan arah gerak non-finite", () => {
    const result = movePlayer(
      { x: 3, y: 5 },
      { x: Number.NaN, y: 0 },
      0.016,
      4,
      0.2,
      openWorld,
    );

    expect(result.position).toEqual({ x: 3, y: 5 });
    expect(result.velocity).toEqual({ x: 0, y: 0 });
  });
});
