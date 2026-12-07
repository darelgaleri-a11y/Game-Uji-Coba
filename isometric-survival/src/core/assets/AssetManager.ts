export interface AssetDefinition<Asset> {
  readonly load: () => Promise<Asset>;
  readonly unload?: (asset: Asset) => void | Promise<void>;
}

type AssetEntryState =
  | "registered"
  | "loading"
  | "loaded"
  | "unloading";

interface InternalAssetEntry {
  readonly load: () => Promise<unknown>;
  unload: ((asset: unknown) => void | Promise<void>) | undefined;
  state: AssetEntryState;
  value: unknown | undefined;
  pending: Promise<unknown> | undefined;
}

export class AssetManager<Assets extends object> {
  private readonly entries = new Map<keyof Assets, InternalAssetEntry>();

  private disposed = false;

  private disposalPromise: Promise<void> | undefined;

  register<Key extends keyof Assets>(
    key: Key,
    definition: AssetDefinition<Assets[Key]>,
  ): void {
    this.assertAvailable();

    if (this.entries.has(key)) {
      throw new Error(`Asset "${String(key)}" sudah terdaftar.`);
    }

    const entry: InternalAssetEntry = {
      load: () => definition.load(),
      unload: undefined,
      state: "registered",
      value: undefined,
      pending: undefined,
    };

    const unload = definition.unload;

    if (unload) {
      entry.unload = (asset) => unload(asset as Assets[Key]);
    }

    this.entries.set(key, entry);
  }

  async load<Key extends keyof Assets>(key: Key): Promise<Assets[Key]> {
    this.assertAvailable();

    const entry = this.requireEntry(key);

    if (entry.state === "loaded") {
      return entry.value as Assets[Key];
    }

    if (entry.state === "loading" && entry.pending) {
      return entry.pending as Promise<Assets[Key]>;
    }

    if (entry.state === "unloading") {
      throw new Error(
        `Asset "${String(key)}" sedang di-unload.`,
      );
    }

    entry.state = "loading";

    const pending = Promise.resolve()
      .then(() => entry.load())
      .then((asset) => {
        entry.value = asset;
        entry.state = "loaded";
        return asset;
      })
      .catch((error: unknown) => {
        entry.state = "registered";
        throw error;
      })
      .finally(() => {
        entry.pending = undefined;
      });

    entry.pending = pending;

    return pending as Promise<Assets[Key]>;
  }

  get<Key extends keyof Assets>(key: Key): Assets[Key] | undefined {
    const entry = this.entries.get(key);

    if (!entry || entry.state !== "loaded") {
      return undefined;
    }

    return entry.value as Assets[Key];
  }

  has<Key extends keyof Assets>(key: Key): boolean {
    return this.entries.get(key)?.state === "loaded";
  }

  async unload<Key extends keyof Assets>(key: Key): Promise<void> {
    this.assertAvailable();

    const entry = this.requireEntry(key);

    await this.unloadEntry(entry);
  }

  get registeredCount(): number {
    return this.entries.size;
  }

  get loadedCount(): number {
    let count = 0;

    for (const entry of this.entries.values()) {
      if (entry.state === "loaded") {
        count += 1;
      }
    }

    return count;
  }

  dispose(): Promise<void> {
    if (this.disposalPromise) {
      return this.disposalPromise;
    }

    this.disposed = true;
    this.disposalPromise = this.disposeAssets();

    return this.disposalPromise;
  }

  private async disposeAssets(): Promise<void> {
    const entries = [...this.entries.values()].reverse();
    const errors: unknown[] = [];

    for (const entry of entries) {
      try {
        await this.unloadEntry(entry);
      } catch (error) {
        errors.push(error);
      }
    }

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        "Satu atau lebih asset gagal dibersihkan.",
      );
    }
  }

  private async unloadEntry(entry: InternalAssetEntry): Promise<void> {
    if (entry.state === "loading" && entry.pending) {
      try {
        await entry.pending;
      } catch {
        // Load yang gagal tidak memiliki asset aktif untuk di-unload.
        return;
      }
    }

    if (entry.state !== "loaded") {
      return;
    }

    const asset = entry.value;
    entry.state = "unloading";

    try {
      if (entry.unload) {
        await entry.unload(asset);
      }

      entry.value = undefined;
      entry.state = "registered";
    } catch (error) {
      // Pertahankan referensi agar kegagalan unload tidak disembunyikan.
      entry.state = "loaded";
      throw error;
    }
  }

  private requireEntry(key: keyof Assets): InternalAssetEntry {
    const entry = this.entries.get(key);

    if (!entry) {
      throw new Error(`Asset "${String(key)}" belum terdaftar.`);
    }

    return entry;
  }

  private assertAvailable(): void {
    if (this.disposed) {
      throw new Error("AssetManager sudah di-dispose.");
    }
  }
}
