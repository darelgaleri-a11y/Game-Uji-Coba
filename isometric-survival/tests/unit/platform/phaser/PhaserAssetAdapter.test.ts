import { describe, expect, it, vi } from "vitest";
import { AssetManager } from "../../../../src/core/assets/AssetManager";
import {
  PhaserAssetAdapter,
  type PhaserEventEmitterLike,
  type PhaserLoaderLike,
  type PhaserSceneAssetHost,
  type PhaserTextureManagerLike,
} from "../../../../src/platform/phaser/PhaserAssetAdapter";

class FakeEventEmitter implements PhaserEventEmitterLike {
  private readonly listeners = new Map<
    string,
    Set<(...args: unknown[]) => void>
  >();

  on(eventName: string, listener: (...args: unknown[]) => void): this {
    this.add(eventName, listener);
    return this;
  }

  once(eventName: string, listener: (...args: unknown[]) => void): this {
    const onceListener = (...args: unknown[]): void => {
      this.off(eventName, onceListener);
      listener(...args);
    };

    this.add(eventName, onceListener);
    return this;
  }

  off(eventName: string, listener: (...args: unknown[]) => void): this {
    this.listeners.get(eventName)?.delete(listener);
    return this;
  }

  emit(eventName: string, ...args: unknown[]): void {
    for (const listener of [...(this.listeners.get(eventName) ?? [])]) {
      listener(...args);
    }
  }

  private add(eventName: string, listener: (...args: unknown[]) => void): void {
    let eventListeners = this.listeners.get(eventName);

    if (!eventListeners) {
      eventListeners = new Set();
      this.listeners.set(eventName, eventListeners);
    }

    eventListeners.add(listener);
  }
}

class FakeTextureManager implements PhaserTextureManagerLike<{ key: string }> {
  private readonly textures = new Map<string, { key: string }>();

  exists(key: string): boolean {
    return this.textures.has(key);
  }

  get(key: string): { key: string } {
    const texture = this.textures.get(key);

    if (!texture) {
      throw new Error(`Missing texture: ${key}`);
    }

    return texture;
  }

  remove(key: string): void {
    this.textures.delete(key);
  }

  add(key: string): { key: string } {
    const texture = { key };
    this.textures.set(key, texture);
    return texture;
  }
}

class FakeLoader implements PhaserLoaderLike {
  private readonly emitter = new FakeEventEmitter();
  private loading = false;
  private readonly textures: FakeTextureManager;
  readonly image = vi.fn((_key: string, _url: string) => undefined);
  readonly start = vi.fn(() => {
    this.loading = true;
  });

  constructor(textures: FakeTextureManager) {
    this.textures = textures;
  }

  on(eventName: string, listener: (...args: unknown[]) => void): this {
    this.emitter.on(eventName, listener);
    return this;
  }

  once(eventName: string, listener: (...args: unknown[]) => void): this {
    this.emitter.once(eventName, listener);
    return this;
  }

  off(eventName: string, listener: (...args: unknown[]) => void): this {
    this.emitter.off(eventName, listener);
    return this;
  }

  isLoading(): boolean {
    return this.loading;
  }

  completeImage(key: string): void {
    this.textures.add(key);
    this.loading = false;
    this.emitter.emit(`filecomplete-image-${key}`);
  }

  failImage(key: string): void {
    this.loading = false;
    this.emitter.emit("loaderror", { key });
  }
}

function createHost(): {
  host: PhaserSceneAssetHost<{ key: string }>;
  loader: FakeLoader;
  textures: FakeTextureManager;
  sceneEvents: FakeEventEmitter;
} {
  const textures = new FakeTextureManager();
  const loader = new FakeLoader(textures);
  const sceneEvents = new FakeEventEmitter();

  return {
    host: { load: loader, textures, events: sceneEvents },
    loader,
    textures,
    sceneEvents,
  };
}

describe("PhaserAssetAdapter", () => {
  it("memuat image melalui Phaser Loader lalu menyimpan texture di AssetManager", async () => {
    const { host, loader } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("tree", "/assets/tree.png");
    const loading = assets.load("tree");

    await Promise.resolve();

    expect(loader.image).toHaveBeenCalledWith("tree", "/assets/tree.png");
    expect(loader.start).toHaveBeenCalledOnce();

    loader.completeImage("tree");

    await expect(loading).resolves.toEqual({ key: "tree" });
    expect(assets.has("tree")).toBe(true);

    await assets.dispose();
  });

  it("menghapus texture ketika AssetManager melakukan unload", async () => {
    const { host, loader, textures } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("rock", "/assets/rock.png");
    const loading = assets.load("rock");
    await Promise.resolve();
    loader.completeImage("rock");
    await loading;

    await assets.unload("rock");

    expect(textures.exists("rock")).toBe(false);
  });

  it("menolak load ketika Phaser melaporkan loaderror", async () => {
    const { host, loader } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("water", "/assets/water.png");
    const loading = assets.load("water");
    await Promise.resolve();
    loader.failImage("water");

    await expect(loading).rejects.toThrow('Gagal memuat image asset "water"');
  });

  it("membatalkan load yang masih berjalan ketika scene shutdown", async () => {
    const { host, sceneEvents } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("bush", "/assets/bush.png");
    const loading = assets.load("bush");
    await Promise.resolve();
    sceneEvents.emit("shutdown");

    await expect(loading).rejects.toThrow("Scene berhenti sebelum asset");
  });

  it("menggunakan texture yang sudah tersedia tanpa memulai loader", async () => {
    const { host, loader, textures } = createHost();
    const texture = textures.add("cached");
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("cached", "/assets/cached.png");

    await expect(assets.load("cached")).resolves.toBe(texture);
    expect(loader.image).not.toHaveBeenCalled();

    await assets.unload("cached");
    expect(textures.exists("cached")).toBe(true);
  });
});
