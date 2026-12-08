import type Phaser from "phaser";
import type { PhaserSceneAssetHost } from "./PhaserAssetAdapter";

/**
 * Exposes only the Phaser Scene APIs required by PhaserAssetAdapter.
 * The core AssetManager remains independent of Phaser.
 */
export function createPhaserSceneAssetHost(
  scene: Phaser.Scene,
): PhaserSceneAssetHost<Phaser.Textures.Texture> {
  return {
    load: {
      on: (eventName, listener) => {
        scene.load.on(eventName, listener);
      },
      once: (eventName, listener) => {
        scene.load.once(eventName, listener);
      },
      off: (eventName, listener) => {
        scene.load.off(eventName, listener);
      },
      image: (key, url) => {
        scene.load.image(key, url);
      },
      isLoading: () => scene.load.isLoading(),
      start: () => {
        scene.load.start();
      },
    },
    textures: {
      exists: (key) => scene.textures.exists(key),
      get: (key) => scene.textures.get(key),
      remove: (key) => {
        scene.textures.remove(key);
      },
    },
    events: {
      on: (eventName, listener) => {
        scene.events.on(eventName, listener);
      },
      once: (eventName, listener) => {
        scene.events.once(eventName, listener);
      },
      off: (eventName, listener) => {
        scene.events.off(eventName, listener);
      },
    },
  };
}
