import { describe, expect, it } from "vitest";
import { resolvePlayerAnimation } from "../../../../src/features/player/domain/PlayerAnimationSystem";

describe("PlayerAnimationSystem", () => {
  it("menghasilkan idle dan mempertahankan arah terakhir", () => {
    expect(
      resolvePlayerAnimation({ x: 0, y: 0 }, "up-left"),
    ).toEqual({
      motion: "idle",
      facing: "up-left",
    });
  });

  it("menentukan arah hadap dari velocity ruang layar", () => {
    expect(
      resolvePlayerAnimation({ x: 1, y: 0 }, "down"),
    ).toEqual({
      motion: "walking",
      facing: "right",
    });

    expect(
      resolvePlayerAnimation({ x: 0, y: -1 }, "down"),
    ).toEqual({
      motion: "walking",
      facing: "up",
    });
  });
});
