import { describe, expect, it, vi } from "vitest";
import { createGameRuntime } from "../../../src/app/composition/createGameRuntime";

describe("Core Runtime integration", () => {
  it("menghubungkan event, state, plugin, asset, performance, dan lifecycle", async () => {
    let timestamp = 100;

    const log = vi.fn();
    const runtime = createGameRuntime({
      log,
      now: () => timestamp,
    });

    const eventSequence: string[] = [];
    const stateSequence: string[] = [];
    const cleanupSequence: string[] = [];

    runtime.events.on("runtime:started", ({ at }) => {
      eventSequence.push(`started:${at}`);
    });

    runtime.events.on("runtime:stopped", ({ at }) => {
      eventSequence.push(`stopped:${at}`);
    });

    runtime.events.on("runtime:disposed", ({ at }) => {
      eventSequence.push(`disposed:${at}`);
    });

    runtime.state.subscribe((state) => {
      stateSequence.push(state.status);
    });

    const unloadAsset = vi.fn((): void => {
      cleanupSequence.push("asset-unload");
    });

    runtime.assets.register("integration-fixture", {
      load: async () => ({ id: "integration-fixture" }),
      unload: unloadAsset,
    });

    const loadedAsset = await runtime.assets.load("integration-fixture");

    const cleanup = vi.fn((): void => {
      cleanupSequence.push("registered-cleanup");
    });

    runtime.lifecycle.register(cleanup);

    runtime.performance.recordFrameTime(20);

    expect(runtime.plugins.getRegisteredPluginIds()).toContain("example.basic");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");
    expect(runtime.assets.has("integration-fixture")).toBe(true);
    expect(runtime.performance.getSnapshot()).toMatchObject({
      frameCount: 1,
      sampleCount: 1,
      averageFrameTimeMs: 20,
    });

    await runtime.start();

    expect(runtime.state.getState().status).toBe("running");
    expect(runtime.plugins.getState("example.basic")).toBe("active");
    expect(log).toHaveBeenCalledWith("Example plugin activated.");

    timestamp = 200;
    await runtime.stop();

    expect(runtime.state.getState().status).toBe("stopped");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");

    timestamp = 300;
    await runtime.dispose();

    expect(runtime.state.getState().status).toBe("disposed");
    expect(runtime.lifecycle.isDisposed).toBe(true);
    expect(runtime.plugins.registeredCount).toBe(0);

    expect(unloadAsset).toHaveBeenCalledWith(loadedAsset);
    expect(cleanup).toHaveBeenCalledOnce();
    expect(cleanupSequence).toEqual([
      "registered-cleanup",
      "asset-unload",
    ]);

    expect(eventSequence).toEqual([
      "started:100",
      "stopped:200",
      "disposed:300",
    ]);

    // State subscribers are cleared during lifecycle cleanup, before the
    // terminal "disposed" state is assigned. The final state remains readable
    // through getState(), while runtime:disposed is the completion event.
    expect(stateSequence).toEqual([
      "starting",
      "running",
      "stopping",
      "stopped",
      "disposing",
    ]);
    expect(runtime.state.subscriberCount).toBe(0);

    expect(log).toHaveBeenCalledWith("Example plugin deactivated.");
    expect(log).toHaveBeenCalledWith("Example plugin disposed.");
    expect(runtime.events.listenerCount("runtime:disposed")).toBe(0);
  });
});
