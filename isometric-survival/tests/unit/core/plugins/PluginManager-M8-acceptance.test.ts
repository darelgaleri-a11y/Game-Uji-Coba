import { describe, expect, it, vi } from "vitest";
import { PluginManager } from "../../../../src/core/plugins/PluginManager";
import { InMemoryPluginPermissionPolicy } from "../../../../src/core/plugins/PluginPermissionPolicy";
import type { GamePlugin } from "../../../../src/core/plugins/PluginContracts";
interface TestAPI { readonly log: (message: string) => void; }
function plugin(
  id: string, dependencies: readonly string[] = [], capabilities: readonly string[] = [],
  hooks: { activate?: () => void | Promise<void>; deactivate?: () => void | Promise<void> } = {},
): GamePlugin<TestAPI> {
  return {
    manifest: { id, version: "1.0.0", apiVersion: "1.0.0", dependencies, capabilities },
    register: vi.fn(), activate: hooks.activate ?? vi.fn(),
    deactivate: hooks.deactivate ?? vi.fn(), dispose: vi.fn(),
  };
}
describe("M8 Plugin Manager acceptance", () => {
  it("activates dependencies before the requested plugin", async () => {
    const order: string[] = [];
    const manager = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0");
    manager.register(plugin("base", [], [], { activate: () => { order.push("base"); } }));
    manager.register(plugin("feature", ["base"], [], { activate: () => { order.push("feature"); } }));
    await manager.activate("feature");
    expect(order).toEqual(["base", "feature"]);
  });
  it("rejects missing dependencies and dependency cycles", async () => {
    const missing = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0");
    missing.register(plugin("feature", ["missing"]));
    await expect(missing.activate("feature")).rejects.toThrow(/dependency/i);
    const cyclic = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0");
    cyclic.register(plugin("a", ["b"]));
    cyclic.register(plugin("b", ["a"]));
    await expect(cyclic.activate("a")).rejects.toThrow(/cycle/i);
  });
  it("requires explicit capability grants", async () => {
    const permissions = new InMemoryPluginPermissionPolicy();
    const manager = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0", permissions);
    manager.register(plugin("weather", [], ["world.read"]));
    await expect(manager.activate("weather")).rejects.toThrow(/izin capability/i);
    permissions.grant("weather", "world.read");
    await manager.activate("weather");
    expect(manager.getState("weather")).toBe("active");
  });
  it("deactivates active dependents before their dependency", async () => {
    const manager = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0");
    manager.register(plugin("base"));
    manager.register(plugin("feature", ["base"]));
    await manager.activate("feature");
    await manager.deactivate("base");
    expect(manager.getState("feature")).toBe("registered");
    expect(manager.getState("base")).toBe("registered");
  });
  it("rolls back dependencies activated during a failed activation", async () => {
    const manager = new PluginManager<TestAPI>({ log: vi.fn() }, "1.0.0");
    const dependency = plugin("base");
    const failing = plugin("feature", ["base"], [], {
      activate: () => { throw new Error("activate failed"); },
    });
    manager.register(dependency);
    manager.register(failing);
    await expect(manager.activate("feature")).rejects.toThrow("activate failed");
    expect(manager.getState("base")).toBe("registered");
    expect(manager.getState("feature")).toBe("failed");
    expect(dependency.deactivate).toHaveBeenCalledOnce();
  });
});
