import { describe, expect, it } from "vitest";
import { Player } from "../../../../src/features/player/domain/Player";

describe("Player domain model", () => {
  it("membuat snapshot awal dari definisi pemain", () => {
    const player = new Player({
      id: "player-1",
      spawn: { x: 4, y: 7 },
      movementSpeed: 3,
      collisionRadius: 0.2,
      interactionRadius: 1.5,
    });

    expect(player.snapshot).toEqual({
      id: "player-1",
      position: { x: 4, y: 7 },
      velocity: { x: 0, y: 0 },
      facing: "down",
      motion: "idle",
    });
  });

  it("menolak id kosong", () => {
    expect(() => new Player({
      id: " ",
      spawn: { x: 0, y: 0 },
      movementSpeed: 3,
      collisionRadius: 0.2,
      interactionRadius: 1,
    })).toThrow("Player id tidak boleh kosong.");
  });

  it("menolak movement speed yang tidak valid", () => {
    expect(() => new Player({
      id: "player-1",
      spawn: { x: 0, y: 0 },
      movementSpeed: 0,
      collisionRadius: 0.2,
      interactionRadius: 1,
    })).toThrow("movementSpeed harus lebih besar dari 0.");
  });

  it("mengembalikan salinan snapshot agar state internal tidak bocor", () => {
    const player = new Player({
      id: "player-1",
      spawn: { x: 1, y: 2 },
      movementSpeed: 3,
      collisionRadius: 0.2,
      interactionRadius: 1,
    });

    const firstSnapshot = player.snapshot;

    // Mutasi pada objek position dari snapshot tidak mengubah domain entity.
    (firstSnapshot.position as { x: number; y: number }).x = 99;

    expect(player.snapshot.position).toEqual({ x: 1, y: 2 });
  });
});
