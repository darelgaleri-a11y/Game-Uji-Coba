import type { GamePlugin } from "../../core/plugins/PluginContracts";

export interface ExamplePluginAPI {
  readonly log: (message: string) => void;
}

export class ExamplePlugin implements GamePlugin<ExamplePluginAPI> {
  readonly manifest = {
    id: "example.basic",
    version: "1.0.0",
    apiVersion: "1.0.0",
    dependencies: [],
    capabilities: [],
  } as const;

  private api: ExamplePluginAPI | undefined;

  register(api: ExamplePluginAPI): void {
    this.api = api;
    this.api.log("Example plugin registered.");
  }

  activate(): void {
    this.api?.log("Example plugin activated.");
  }

  deactivate(): void {
    this.api?.log("Example plugin deactivated.");
  }

  dispose(): void {
    this.api?.log("Example plugin disposed.");
    this.api = undefined;
  }
}
