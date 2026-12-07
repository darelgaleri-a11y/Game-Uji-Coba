import { describe, expect, it, vi } from "vitest";
import { PluginManager } from "../../../../src/core/plugins/PluginManager";
import type { GamePlugin } from "../../../../src/core/plugins/PluginContracts";
import { ExamplePlugin } from "../../../../src/plugins/built-in/ExamplePlugin";

interface TestAPI {
  readonly log: (message: string) => void;
}

function createPlugin(
  id: string,
  overrides: Partial<GamePlugin<TestAPI>> = {},
): GamePlugin<TestAPI> {
  return {
    manifest: {
      id,
      version: "1.0.0",
      apiVersion: "1.0.0",
      dependencies: [],
      capabilities: [],
    },
    register: vi.fn(),
    activate: vi.fn(),
    deactivate: vi.fn(),
    dispose: vi.fn(),
    ...overrides,
  };
}

describe("PluginManager", () => {
  it("mendaftarkan plugin dan memberikan Plugin API", () => {
    const api: TestAPI = { log: vi.fn() };
    const manager = new PluginManager(api, "1.0.0");
    const plugin = createPlugin("test.plugin");

    manager.register(plugin);

    expect(plugin.register).toHaveBeenCalledWith(api);
    expect(manager.getState("test.plugin")).toBe("registered");
    expect(manager.registeredCount).toBe(1);
  });

  it("menolak ID plugin yang duplikat", () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );

    manager.register(createPlugin("duplicate"));

    expect(() => {
      manager.register(createPlugin("duplicate"));
    }).toThrow('Plugin "duplicate" sudah terdaftar.');
  });

  it("menolak API version yang tidak kompatibel", () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );

    const plugin = createPlugin("wrong.api", {
      manifest: {
        id: "wrong.api",
        version: "1.0.0",
        apiVersion: "2.0.0",
        dependencies: [],
        capabilities: [],
      },
    });

    expect(() => manager.register(plugin)).toThrow(
      "runtime menyediakan 1.0.0",
    );
  });

  it("mengaktifkan dan menonaktifkan plugin", async () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const plugin = createPlugin("lifecycle");

    manager.register(plugin);

    await manager.activate("lifecycle");

    expect(plugin.activate).toHaveBeenCalledOnce();
    expect(manager.getState("lifecycle")).toBe("active");

    await manager.deactivate("lifecycle");

    expect(plugin.deactivate).toHaveBeenCalledOnce();
    expect(manager.getState("lifecycle")).toBe("registered");
  });

  it("dapat meng-unregister plugin setelah deactivation", async () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const plugin = createPlugin("remove");

    manager.register(plugin);
    await manager.activate("remove");
    await manager.unregister("remove");

    expect(plugin.deactivate).toHaveBeenCalledOnce();
    expect(plugin.dispose).toHaveBeenCalledOnce();
    expect(manager.getState("remove")).toBeUndefined();
  });

  it("dispose membersihkan plugin dalam urutan terbalik", async () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const calls: string[] = [];

    const first = createPlugin("first", {
      dispose: () => { calls.push("first"); },
    });
    const second = createPlugin("second", {
      dispose: () => { calls.push("second"); },
    });

    manager.register(first);
    manager.register(second);

    await manager.dispose();
    await manager.dispose();

    expect(calls).toEqual(["second", "first"]);
    expect(manager.registeredCount).toBe(0);
  });


  it("dapat mendaftarkan ExamplePlugin yang disediakan", () => {
    const messages: string[] = [];
    const manager = new PluginManager(
      { log: (message: string) => messages.push(message) },
      "1.0.0",
    );

    manager.register(new ExamplePlugin());

    expect(manager.getState("example.basic")).toBe("registered");
    expect(messages).toContain("Example plugin registered.");
  });

  it("membersihkan plugin jika proses register gagal", () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const plugin = createPlugin("register.failure", {
      register: vi.fn(() => {
        throw new Error("registration failed");
      }),
    });

    expect(() => manager.register(plugin)).toThrow("registration failed");
    expect(plugin.dispose).toHaveBeenCalledOnce();
    expect(manager.registeredCount).toBe(0);
  });

  it("menonaktifkan plugin aktif ketika manager di-dispose", async () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const plugin = createPlugin("active.dispose");

    manager.register(plugin);
    await manager.activate("active.dispose");
    await manager.dispose();

    expect(plugin.deactivate).toHaveBeenCalledOnce();
    expect(plugin.dispose).toHaveBeenCalledOnce();
  });

  it("mencatat kegagalan aktivasi dan mengizinkan percobaan ulang", async () => {
    const manager = new PluginManager<TestAPI>(
      { log: vi.fn() },
      "1.0.0",
    );
    const activate = vi.fn()
      .mockRejectedValueOnce(new Error("temporary"))
      .mockResolvedValueOnce(undefined);

    manager.register(createPlugin("retry", { activate }));

    await expect(manager.activate("retry")).rejects.toThrow("temporary");
    expect(manager.getState("retry")).toBe("failed");

    await manager.activate("retry");

    expect(manager.getState("retry")).toBe("active");
    expect(activate).toHaveBeenCalledTimes(2);
  });
});
