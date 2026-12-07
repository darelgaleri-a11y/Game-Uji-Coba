import { describe, expect, it, vi } from "vitest";
import type { CorePluginAPI } from "../../../../src/core/plugins/CorePluginAPI";
import type { GamePlugin } from "../../../../src/core/plugins/PluginContracts";
import { createGameRuntime } from "../../../../src/app/composition/createGameRuntime";

function createFailingPlugin(): GamePlugin<CorePluginAPI> {
  return {
    manifest: {
      id: "test.startup-failure",
      version: "1.0.0",
      apiVersion: "1.0.0",
      dependencies: [],
      capabilities: [],
    },
    register: vi.fn(),
    activate: vi.fn(() => {
      throw new Error("plugin activation failed");
    }),
    deactivate: vi.fn(),
    dispose: vi.fn(),
  };
}

describe("GameRuntime", () => {
  it("menginisialisasi seluruh core service dan plugin contoh", () => {
    const runtime = createGameRuntime({ log: vi.fn() });

    expect(runtime.state.getState().status).toBe("created");
    expect(runtime.plugins.getRegisteredPluginIds()).toContain("example.basic");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");
    expect(runtime.assets.registeredCount).toBe(0);
    expect(runtime.performance.getSnapshot().sampleCount).toBe(0);
  });

  it("mengaktifkan plugin dan menerbitkan runtime:started", async () => {
    const log = vi.fn();
    const runtime = createGameRuntime({
      log,
      now: () => 1234,
    });
    const started = vi.fn();

    runtime.events.on("runtime:started", started);

    await runtime.start();

    expect(runtime.state.getState().status).toBe("running");
    expect(runtime.plugins.getState("example.basic")).toBe("active");
    expect(started).toHaveBeenCalledWith({ at: 1234 });
    expect(log).toHaveBeenCalledWith("Example plugin activated.");

    await runtime.dispose();
  });

  it("dapat dihentikan lalu dimulai kembali", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });

    await runtime.start();
    await runtime.stop();

    expect(runtime.state.getState().status).toBe("stopped");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");

    await runtime.start();

    expect(runtime.state.getState().status).toBe("running");
    expect(runtime.plugins.getState("example.basic")).toBe("active");

    await runtime.dispose();
  });

  it("mengembalikan error dan rollback plugin jika startup gagal", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });
    runtime.plugins.register(createFailingPlugin());

    await expect(runtime.start()).rejects.toThrow("plugin activation failed");

    expect(runtime.state.getState().status).toBe("failed");
    expect(runtime.plugins.getState("example.basic")).toBe("registered");
    expect(runtime.plugins.getState("test.startup-failure")).toBe("failed");

    await runtime.dispose();
  });

  it("membersihkan service dan menerbitkan runtime:disposed", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });
    const disposed = vi.fn();

    runtime.events.on("runtime:disposed", disposed);
    await runtime.start();
    await runtime.dispose();

    expect(runtime.state.getState().status).toBe("disposed");
    expect(runtime.lifecycle.isDisposed).toBe(true);
    expect(runtime.plugins.registeredCount).toBe(0);
    expect(disposed).toHaveBeenCalledOnce();
    expect(runtime.events.listenerCount("runtime:disposed")).toBe(0);

    await runtime.dispose();
  });

  it("menolak start setelah runtime di-dispose", async () => {
    const runtime = createGameRuntime({ log: vi.fn() });

    await runtime.dispose();

    await expect(runtime.start()).rejects.toThrow(
      "GameRuntime tidak dapat dimulai setelah disposal.",
    );
  });
});
