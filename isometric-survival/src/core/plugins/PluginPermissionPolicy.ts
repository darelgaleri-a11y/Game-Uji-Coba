export interface PluginPermissionPolicy {
  hasPermission(pluginId: string, capability: string): boolean;
}
export class PluginPermissionError extends Error {
  constructor(pluginId: string, capability: string) {
    super(`Plugin "${pluginId}" tidak memiliki izin capability "${capability}".`);
    this.name = "PluginPermissionError";
  }
}
/** Explicit allow-list. No capability is granted implicitly. */
export class InMemoryPluginPermissionPolicy implements PluginPermissionPolicy {
  private readonly grants = new Set<string>();
  grant(pluginId: string, capability: string): void {
    this.assertInput(pluginId, capability);
    this.grants.add(this.key(pluginId, capability));
  }
  revoke(pluginId: string, capability: string): void {
    this.assertInput(pluginId, capability);
    this.grants.delete(this.key(pluginId, capability));
  }
  revokeAll(pluginId: string): void {
    const prefix = `${pluginId}\u0000`;
    for (const grant of this.grants) {
      if (grant.startsWith(prefix)) this.grants.delete(grant);
    }
  }
  hasPermission(pluginId: string, capability: string): boolean {
    return this.grants.has(this.key(pluginId, capability));
  }
  listGranted(pluginId: string): readonly string[] {
    const prefix = `${pluginId}\u0000`;
    return [...this.grants].filter((grant) => grant.startsWith(prefix))
      .map((grant) => grant.slice(prefix.length)).sort();
  }
  private key(pluginId: string, capability: string): string {
    return `${pluginId}\u0000${capability}`;
  }
  private assertInput(pluginId: string, capability: string): void {
    if (!pluginId.trim() || !capability.trim()) throw new Error("Plugin ID dan capability tidak boleh kosong.");
  }
}
/** Invoke at the point a privileged API operation is performed. */
export class PluginCapabilityGuard {
  private readonly policy: PluginPermissionPolicy;

  constructor(policy: PluginPermissionPolicy) {
    this.policy = policy;
  }
  assertAllowed(pluginId: string, capability: string): void {
    if (!this.policy.hasPermission(pluginId, capability)) {
      throw new PluginPermissionError(pluginId, capability);
    }
  }
  canUse(pluginId: string, capability: string): boolean {
    return this.policy.hasPermission(pluginId, capability);
  }
}
