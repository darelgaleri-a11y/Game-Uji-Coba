import { describe, expect, it, vi } from "vitest";
import type Phaser from "phaser";
import { createPhaserSceneAssetHost } from "../../../../src/platform/phaser/createPhaserSceneAssetHost";

describe("createPhaserSceneAssetHost", () => {
  it("meneruskan operasi loader ke Phaser Scene", () => {
    const scene = {
      load: {
        on: vi.fn(),
        once: vi.fn(),
        off: vi.fn(),
        image: vi.fn(),
        isLoading: vi.fn(() => false),
        start: vi.fn(),
      },
      textures: {
        exists: vi.fn(() => true),
        get: vi.fn(() => ({ key: "hero" })),
        remove: vi.fn(),
      },
      events: {
        on: vi.fn(),
        once: vi.fn(),
        off: vi.fn(),
      },
    } as unknown as Phaser.Scene;

    const host = createPhaserSceneAssetHost(scene);
    const listener = vi.fn();

    host.load.on("loaderror", listener);
    host.load.once("complete", listener);
    host.load.off("loaderror", listener);
    host.load.image("hero", "/assets/hero.png");

    expect(host.load.isLoading()).toBe(false);
    host.load.start();

    expect(scene.load.on).toHaveBeenCalledWith("loaderror", listener);
    expect(scene.load.once).toHaveBeenCalledWith("complete", listener);
    expect(scene.load.off).toHaveBeenCalledWith("loaderror", listener);
    expect(scene.load.image).toHaveBeenCalledWith(
      "hero",
      "/assets/hero.png",
    );
    expect(scene.load.start).toHaveBeenCalledOnce();
  });

  it("meneruskan operasi texture dan scene event", () => {
    const texture = { key: "hero" };

    const scene = {
      load: {
        on: vi.fn(),
        once: vi.fn(),
        off: vi.fn(),
        image: vi.fn(),
        isLoading: vi.fn(() => false),
        start: vi.fn(),
      },
      textures: {
        exists: vi.fn(() => true),
        get: vi.fn(() => texture),
        remove: vi.fn(),
      },
      events: {
        on: vi.fn(),
        once: vi.fn(),
        off: vi.fn(),
      },
    } as unknown as Phaser.Scene;

    const host = createPhaserSceneAssetHost(scene);
    const listener = vi.fn();

    expect(host.textures.exists("hero")).toBe(true);
    expect(host.textures.get("hero")).toBe(texture);
    host.textures.remove("hero");

    host.events.on("shutdown", listener);
    host.events.once("destroy", listener);
    host.events.off("shutdown", listener);

    expect(scene.textures.exists).toHaveBeenCalledWith("hero");
    expect(scene.textures.get).toHaveBeenCalledWith("hero");
    expect(scene.textures.remove).toHaveBeenCalledWith("hero");
    expect(scene.events.on).toHaveBeenCalledWith("shutdown", listener);
    expect(scene.events.once).toHaveBeenCalledWith("destroy", listener);
    expect(scene.events.off).toHaveBeenCalledWith("shutdown", listener);
  });
});
