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

  listenerCount(eventName: string): number {
    return this.listeners.get(eventName)?.size ?? 0;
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

class FakeTextureManager
  implements PhaserTextureManagerLike<{ readonly key: string }>
{
  private readonly textures = new Map<string, { readonly key: string }>();

  exists(key: string): boolean {
    return this.textures.has(key);
  }

  get(key: string): { readonly key: string } {
    const texture = this.textures.get(key);

    if (!texture) {
      throw new Error(`Texture tidak ditemukan: ${key}`);
    }

    return texture;
  }

  remove(key: string): void {
    this.textures.delete(key);
  }
}

class FakeLoader extends FakeEventEmitter implements PhaserLoaderLike {
  readonly image = vi.fn((_key: string, _url: string) => undefined);
  readonly start = vi.fn(() => undefined);

  isLoading(): boolean {
    return false;
  }
}

function createHost(): {
  readonly host: PhaserSceneAssetHost<{ readonly key: string }>;
  readonly loader: FakeLoader;
  readonly loaderEvents: FakeEventEmitter;
  readonly textures: FakeTextureManager;
  readonly sceneEvents: FakeEventEmitter;
} {
  const loaderEvents = new FakeEventEmitter();
  const loader = new FakeLoader();
  const textures = new FakeTextureManager();
  const sceneEvents = new FakeEventEmitter();

  const host: PhaserSceneAssetHost<{ readonly key: string }> = {
    load: {
      on: (eventName, listener) => loaderEvents.on(eventName, listener),
      once: (eventName, listener) => loaderEvents.once(eventName, listener),
      off: (eventName, listener) => loaderEvents.off(eventName, listener),
      image: (key, url) => loader.image(key, url),
      isLoading: () => loader.isLoading(),
      start: () => loader.start(),
    },
    textures,
    events: sceneEvents,
  };

  return {
    host,
    loader,
    loaderEvents,
    textures,
    sceneEvents,
  };
}

describe("PhaserAssetAdapter disposal", () => {
  it("membatalkan pending load dan melepas seluruh listener saat dispose", async () => {
    const { host, loader, loaderEvents, sceneEvents } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.registerImage("hero", "/assets/hero.png");

    const loading = assets.load("hero");
    await Promise.resolve();

    expect(loader.image).toHaveBeenCalledWith(
      "hero",
      "/assets/hero.png",
    );

    adapter.dispose();

    await expect(loading).rejects.toThrow(
      'PhaserAssetAdapter di-dispose sebelum asset "hero" selesai dimuat.',
    );

    expect(loaderEvents.listenerCount("filecomplete-image-hero")).toBe(0);
    expect(loaderEvents.listenerCount("loaderror")).toBe(0);
    expect(sceneEvents.listenerCount("shutdown")).toBe(0);
    expect(sceneEvents.listenerCount("destroy")).toBe(0);

    await assets.dispose();
  });

  it("dispose bersifat idempotent dan menolak registrasi baru", () => {
    const { host } = createHost();
    const assets = new AssetManager<Record<string, unknown>>();
    const adapter = new PhaserAssetAdapter(host, assets);

    adapter.dispose();
    adapter.dispose();

    expect(() => {
      adapter.registerImage("late", "/assets/late.png");
    }).toThrow("PhaserAssetAdapter sudah di-dispose.");
  });
});
