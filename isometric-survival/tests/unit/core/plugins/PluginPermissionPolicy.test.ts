import { describe, expect, it } from "vitest";
import {
  InMemoryPluginPermissionPolicy, PluginCapabilityGuard, PluginPermissionError,
} from "../../../../src/core/plugins/PluginPermissionPolicy";
describe("PluginPermissionPolicy", () => {
  it("denies by default and grants only explicit plugin-capability pairs", () => {
    const policy = new InMemoryPluginPermissionPolicy();
    expect(policy.hasPermission("weather", "world.read")).toBe(false);
    policy.grant("weather", "world.read");
    expect(policy.hasPermission("weather", "world.read")).toBe(true);
    expect(policy.hasPermission("farming", "world.read")).toBe(false);
    expect(policy.hasPermission("weather", "inventory.write")).toBe(false);
  });
  it("revokes one permission or all permissions for a plugin", () => {
    const policy = new InMemoryPluginPermissionPolicy();
    policy.grant("weather", "world.read");
    policy.grant("weather", "environment.write");
    policy.revoke("weather", "world.read");
    expect(policy.listGranted("weather")).toEqual(["environment.write"]);
    policy.revokeAll("weather");
    expect(policy.listGranted("weather")).toEqual([]);
  });
  it("guards privileged operations at call time", () => {
    const policy = new InMemoryPluginPermissionPolicy();
    const guard = new PluginCapabilityGuard(policy);
    expect(() => guard.assertAllowed("weather", "world.read")).toThrow(PluginPermissionError);
    policy.grant("weather", "world.read");
    expect(() => guard.assertAllowed("weather", "world.read")).not.toThrow();
  });
});
