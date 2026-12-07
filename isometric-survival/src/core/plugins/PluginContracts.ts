export interface PluginManifest {
  readonly id: string;
  readonly version: string;
  readonly apiVersion: string;
  readonly dependencies: readonly string[];
  readonly capabilities: readonly string[];
}

export interface GamePlugin<API> {
  readonly manifest: PluginManifest;

  register(api: API): void;

  activate(): void | Promise<void>;

  deactivate(): void | Promise<void>;

  dispose(): void;
}

export type PluginState =
  | "registered"
  | "activating"
  | "active"
  | "deactivating"
  | "failed"
  | "disposed";
