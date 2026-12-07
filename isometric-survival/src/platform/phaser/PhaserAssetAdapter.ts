import type { AssetManager } from "../../core/assets/AssetManager";

export interface PhaserEventEmitterLike {
  on(eventName: string, listener: (...args: unknown[]) => void): unknown;
  once(eventName: string, listener: (...args: unknown[]) => void): unknown;
  off(eventName: string, listener: (...args: unknown[]) => void): unknown;
}

export interface PhaserLoaderLike extends PhaserEventEmitterLike {
  image(key: string, url: string): unknown;
  isLoading(): boolean;
  start(): unknown;
}

export interface PhaserTextureManagerLike<Texture> {
  exists(key: string): boolean;
  get(key: string): Texture;
  remove(key: string): unknown;
}

export interface PhaserSceneAssetHost<Texture> {
  readonly load: PhaserLoaderLike;
  readonly textures: PhaserTextureManagerLike<Texture>;
  readonly events: PhaserEventEmitterLike;
}

/**
 * Registers Phaser image textures with the framework-independent AssetManager.
 * The adapter rejects pending loads if its scene shuts down or is destroyed.
 */
export class PhaserAssetAdapter<Texture> {
  private readonly scene: PhaserSceneAssetHost<Texture>;
  private readonly assets: AssetManager<Record<string, unknown>>;
  private readonly ownedTextureKeys = new Set<string>();

  constructor(
    scene: PhaserSceneAssetHost<Texture>,
    assets: AssetManager<Record<string, unknown>>,
  ) {
    this.scene = scene;
    this.assets = assets;
  }

  registerImage(key: string, url: string): void {
    if (key.trim().length === 0) {
      throw new Error("Asset image key tidak boleh kosong.");
    }

    if (url.trim().length === 0) {
      throw new Error(`URL image untuk asset "${key}" tidak boleh kosong.`);
    }

    this.assets.register(key, {
      load: () => this.loadImage(key, url),
      unload: () => this.removeTexture(key),
    });
  }

  private loadImage(key: string, url: string): Promise<unknown> {
    if (this.scene.textures.exists(key)) {
      return Promise.resolve(this.scene.textures.get(key));
    }

    const loader = this.scene.load;
    const completeEvent = `filecomplete-image-${key}`;

    return new Promise<unknown>((resolve, reject) => {
      let settled = false;

      const cleanup = (): void => {
        loader.off(completeEvent, onComplete);
        loader.off("loaderror", onLoadError);
        this.scene.events.off("shutdown", onSceneShutdown);
        this.scene.events.off("destroy", onSceneShutdown);
      };

      const finish = (action: () => void): void => {
        if (settled) {
          return;
        }

        settled = true;
        cleanup();
        action();
      };

      const onComplete = (): void => {
        finish(() => {
          if (!this.scene.textures.exists(key)) {
            reject(new Error(`Texture "${key}" tidak ditemukan setelah load.`));
            return;
          }

          this.ownedTextureKeys.add(key);
          resolve(this.scene.textures.get(key));
        });
      };

      const onLoadError = (...args: unknown[]): void => {
        const file = args[0];

        if (
          typeof file !== "object" ||
          file === null ||
          !("key" in file) ||
          file.key !== key
        ) {
          return;
        }

        finish(() => {
          reject(new Error(`Gagal memuat image asset "${key}" dari ${url}.`));
        });
      };

      const onSceneShutdown = (): void => {
        finish(() => {
          reject(new Error(`Scene berhenti sebelum asset "${key}" selesai dimuat.`));
        });
      };

      loader.once(completeEvent, onComplete);
      loader.on("loaderror", onLoadError);
      this.scene.events.once("shutdown", onSceneShutdown);
      this.scene.events.once("destroy", onSceneShutdown);

      try {
        loader.image(key, url);

        if (!loader.isLoading()) {
          loader.start();
        }
      } catch (error) {
        finish(() => reject(error));
      }
    });
  }

  private removeTexture(key: string): void {
    if (!this.ownedTextureKeys.has(key)) {
      return;
    }

    this.ownedTextureKeys.delete(key);

    if (this.scene.textures.exists(key)) {
      this.scene.textures.remove(key);
    }
  }
}
