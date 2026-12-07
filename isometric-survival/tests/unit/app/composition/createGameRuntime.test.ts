import { describe, expect, it, vi } from "vitest";
import { createGameRuntime } from "../../../../src/app/composition/createGameRuntime";

describe("createGameRuntime", () => {
  it("menerapkan opsi performance dan logger yang diberikan", async () => {
    const log = vi.fn();
    const runtime = createGameRuntime({
      log,
      targetFps: 60,
      sampleSize: 8,
      now: () => 10,
    });

    expect(runtime.performance.getSnapshot()).toMatchObject({
      targetFps: 60,
      targetFrameTimeMs: 1000 / 60,
      sampleCount: 0,
    });

    await runtime.start();

    expect(log).toHaveBeenCalledWith("Example plugin registered.");
    expect(log).toHaveBeenCalledWith("Example plugin activated.");

    await runtime.dispose();
  });
});
