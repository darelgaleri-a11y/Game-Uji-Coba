import { describe, expect, it, vi } from "vitest";
import { createGameRuntime } from "../../../src/app/composition/createGameRuntime";
import type { CorePluginAPI } from "../../../src/core/plugins/CorePluginAPI";
import type { GamePlugin } from "../../../src/core/plugins/PluginContracts";

function createTrackedPlugin(
  order: string[],
): GamePlugin<CorePluginAPI> {
  return {
    manifest: {
      id: "integration.tracked",
      version: "1.0.0",
      apiVersion: "1.0.0",
      dependencies: [],
      capabilities: [],
    },
    register: vi.fn(),
    activate: vi.fn(() => {
      order.push("plugin:activate");
    }),
    deactivate: vi.fn(() => {
      order.push("plugin:deactivate");
    }),
    dispose: vi.fn(() => {
      order.push("plugin:dispose");
    }),
  };
}

describe("M2.06 - Core Architecture Integration", () => {
  it("merangkai seluruh core service dan mendaftarkan example plugin", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });

    expect(runtime.events).toBeDefined();
    expect(runtime.lifecycle).toBeDefined();
    expect(runtime.state.getState()).toEqual({ status: "created" });
    expect(runtime.plugins.getRegisteredPluginIds()).toContain("example.basic");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");
    expect(runtime.assets.registeredCount).toBe(0);
    expect(runtime.performance.getSnapshot().sampleCount).toBe(0);

    await runtime.dispose();

    expect(runtime.lifecycle.isDisposed).toBe(true);
  });

  it("mengaktifkan plugin dan mengirim event runtime melalui event bus", async () => {
    const runtime = createGameRuntime({
      log: vi.fn(),
      now: () => 42,
    });
    const pluginOrder: string[] = [];
    const plugin = createTrackedPlugin(pluginOrder);
    const started = vi.fn();
    const disposed = vi.fn();

    runtime.plugins.register(plugin);
    runtime.events.on("runtime:started", started);
    runtime.events.on("runtime:disposed", disposed);

    await runtime.start();

    expect(runtime.state.getState().status).toBe("running");
    expect(runtime.plugins.getState("example.basic")).toBe("active");
    expect(runtime.plugins.getState("integration.tracked")).toBe("active");
    expect(started).toHaveBeenCalledWith({ at: 42 });
    expect(plugin.activate).toHaveBeenCalledOnce();

    await runtime.dispose();

    expect(disposed).toHaveBeenCalledOnce();
    expect(runtime.events.listenerCount("runtime:disposed")).toBe(0);
    expect(pluginOrder).toEqual([
      "plugin:activate",
      "plugin:deactivate",
      "plugin:dispose",
    ]);
  });

  it("mengintegrasikan asset, performance, dan cleanup saat runtime dispose", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });
    const order: string[] = [];
    const plugin = createTrackedPlugin(order);
    const asset = { id: "integration-asset" };
    const unloadAsset = vi.fn((loadedAsset: unknown) => {
      expect(loadedAsset).toBe(asset);
      order.push("asset:unload");
    });

    runtime.plugins.register(plugin);

    runtime.assets.register("integration.asset", {
      load: async () => asset,
      unload: unloadAsset,
    });

    runtime.lifecycle.register(() => {
      order.push("custom:cleanup");
    });

    await runtime.assets.load("integration.asset");
    runtime.performance.recordFrameTime(16);

    expect(runtime.assets.get("integration.asset")).toBe(asset);
    expect(runtime.performance.getSnapshot()).toMatchObject({
      frameCount: 1,
      sampleCount: 1,
      averageFrameTimeMs: 16,
    });

    await runtime.start();
    await runtime.dispose();
    await runtime.dispose();

    expect(order).toEqual([
      "plugin:activate",
      "plugin:deactivate",
      "custom:cleanup",
      "plugin:dispose",
      "asset:unload",
    ]);
    expect(unloadAsset).toHaveBeenCalledOnce();
    expect(runtime.assets.loadedCount).toBe(0);
    expect(runtime.plugins.registeredCount).toBe(0);
    expect(runtime.lifecycle.isDisposed).toBe(true);
    expect(runtime.state.subscriberCount).toBe(0);
  });
});
