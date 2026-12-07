import type {
  GamePlugin,
  PluginState,
} from "./PluginContracts";

interface PluginRecord<API> {
  readonly plugin: GamePlugin<API>;
  state: PluginState;
}

export class PluginManager<API> {
  private readonly plugins = new Map<string, PluginRecord<API>>();

  private readonly api: API;

  private readonly supportedApiVersion: string;

  private disposed = false;

  private disposalPromise: Promise<void> | undefined;

  constructor(api: API, supportedApiVersion: string) {
    this.api = api;
    this.supportedApiVersion = supportedApiVersion;

    if (supportedApiVersion.trim().length === 0) {
      throw new Error("Plugin API version tidak boleh kosong.");
    }
  }

  register(plugin: GamePlugin<API>): void {
    this.assertAvailable();

    this.validateManifest(plugin);

    const { id } = plugin.manifest;

    if (this.plugins.has(id)) {
      throw new Error(`Plugin "${id}" sudah terdaftar.`);
    }

    // Register dijalankan sebelum plugin masuk registry.
    // Jika register gagal, bersihkan resource yang mungkin sudah dibuat plugin.
    try {
      plugin.register(this.api);
    } catch (registrationError) {
      try {
        plugin.dispose();
      } catch (cleanupError) {
        throw new AggregateError(
          [registrationError, cleanupError],
          `Plugin "${id}" gagal registrasi dan cleanup.`,
        );
      }

      throw registrationError;
    }

    this.plugins.set(id, {
      plugin,
      state: "registered",
    });
  }

  async activate(id: string): Promise<void> {
    this.assertAvailable();

    const record = this.requirePlugin(id);

    if (record.state === "active") {
      return;
    }

    if (record.state !== "registered" && record.state !== "failed") {
      throw new Error(
        `Plugin "${id}" tidak dapat diaktifkan dari state "${record.state}".`,
      );
    }

    record.state = "activating";

    try {
      await record.plugin.activate();
      record.state = "active";
    } catch (error) {
      record.state = "failed";
      throw error;
    }
  }

  async deactivate(id: string): Promise<void> {
    this.assertAvailable();

    const record = this.requirePlugin(id);

    if (record.state === "registered") {
      return;
    }

    if (record.state !== "active") {
      throw new Error(
        `Plugin "${id}" tidak dapat dinonaktifkan dari state "${record.state}".`,
      );
    }

    record.state = "deactivating";

    try {
      await record.plugin.deactivate();
      record.state = "registered";
    } catch (error) {
      // Jika deactivation gagal, plugin dianggap masih aktif.
      record.state = "active";
      throw error;
    }
  }

  async unregister(id: string): Promise<void> {
    this.assertAvailable();

    const record = this.requirePlugin(id);

    if (record.state === "active") {
      await this.deactivate(id);
    }

    if (
      record.state === "activating" ||
      record.state === "deactivating"
    ) {
      throw new Error(
        `Plugin "${id}" sedang menjalankan transisi lifecycle.`,
      );
    }

    try {
      record.plugin.dispose();
      record.state = "disposed";
      this.plugins.delete(id);
    } catch (error) {
      record.state = "failed";
      throw error;
    }
  }

  getState(id: string): PluginState | undefined {
    return this.plugins.get(id)?.state;
  }

  getRegisteredPluginIds(): readonly string[] {
    return [...this.plugins.keys()];
  }

  get registeredCount(): number {
    return this.plugins.size;
  }

  dispose(): Promise<void> {
    if (this.disposalPromise) {
      return this.disposalPromise;
    }

    this.disposed = true;
    this.disposalPromise = this.disposePlugins();

    return this.disposalPromise;
  }

  private async disposePlugins(): Promise<void> {
    const records = [...this.plugins.values()].reverse();
    const errors: unknown[] = [];

    for (const record of records) {
      if (record.state === "active") {
        try {
          await record.plugin.deactivate();
          record.state = "registered";
        } catch (error) {
          errors.push(error);
        }
      }

      try {
        record.plugin.dispose();
        record.state = "disposed";
      } catch (error) {
        errors.push(error);
        record.state = "failed";
      }
    }

    this.plugins.clear();

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        "Satu atau lebih plugin gagal dibersihkan.",
      );
    }
  }

  private validateManifest(plugin: GamePlugin<API>): void {
    const manifest = plugin.manifest;

    if (
      manifest.id.trim().length === 0 ||
      manifest.version.trim().length === 0 ||
      manifest.apiVersion.trim().length === 0
    ) {
      throw new Error(
        "Plugin manifest harus memiliki id, version, dan apiVersion.",
      );
    }

    if (manifest.apiVersion !== this.supportedApiVersion) {
      throw new Error(
        `Plugin "${manifest.id}" membutuhkan API ${manifest.apiVersion}, ` +
        `sedangkan runtime menyediakan ${this.supportedApiVersion}.`,
      );
    }

    if (
      !Array.isArray(manifest.dependencies) ||
      !Array.isArray(manifest.capabilities)
    ) {
      throw new Error(
        `Plugin "${manifest.id}" memiliki manifest yang tidak valid.`,
      );
    }
  }

  private requirePlugin(id: string): PluginRecord<API> {
    const record = this.plugins.get(id);

    if (!record) {
      throw new Error(`Plugin "${id}" tidak ditemukan.`);
    }

    return record;
  }

  private assertAvailable(): void {
    if (this.disposed) {
      throw new Error("PluginManager sudah di-dispose.");
    }
  }
}
