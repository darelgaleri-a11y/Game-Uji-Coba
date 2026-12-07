import { describe, expect, it, vi } from "vitest";
import { AssetManager } from "../../../../src/core/assets/AssetManager";

interface TestAssets {
  texture: { readonly width: number };
  config: string;
}

describe("AssetManager", () => {
  it("mendaftarkan dan memuat asset", async () => {
    const manager = new AssetManager<TestAssets>();

    manager.register("texture", {
      load: async () => ({ width: 64 }),
    });

    const asset = await manager.load("texture");

    expect(asset.width).toBe(64);
    expect(manager.has("texture")).toBe(true);
    expect(manager.loadedCount).toBe(1);
  });

  it("menggunakan hasil cache saat asset dimuat kembali", async () => {
    const manager = new AssetManager<TestAssets>();
    const load = vi.fn(async () => ({ width: 32 }));

    manager.register("texture", { load });

    const first = await manager.load("texture");
    const second = await manager.load("texture");

    expect(first).toBe(second);
    expect(load).toHaveBeenCalledOnce();
  });

  it("menggabungkan permintaan load yang berjalan bersamaan", async () => {
    const manager = new AssetManager<TestAssets>();
    let resolveLoad: ((value: { width: number }) => void) | undefined;

    const load = vi.fn(
      () => new Promise<{ width: number }>((resolve) => {
        resolveLoad = resolve;
      }),
    );

    manager.register("texture", { load });

   const firstPromise = manager.load("texture");
const secondPromise = manager.load("texture");

await Promise.resolve();

expect(load).toHaveBeenCalledOnce();

    resolveLoad?.({ width: 128 });

    await expect(firstPromise).resolves.toEqual({ width: 128 });
    await expect(secondPromise).resolves.toEqual({ width: 128 });
  });

  it("menjalankan disposer ketika asset di-unload", async () => {
    const manager = new AssetManager<TestAssets>();
    const unload = vi.fn();

    manager.register("texture", {
      load: async () => ({ width: 64 }),
      unload,
    });

    await manager.load("texture");
    await manager.unload("texture");

    expect(unload).toHaveBeenCalledWith({ width: 64 });
    expect(manager.has("texture")).toBe(false);
    expect(manager.loadedCount).toBe(0);
  });

  it("mengizinkan load ulang setelah unload", async () => {
    const manager = new AssetManager<TestAssets>();
    const load = vi.fn(async () => ({ width: 64 }));

    manager.register("texture", { load });

    await manager.load("texture");
    await manager.unload("texture");
    await manager.load("texture");

    expect(load).toHaveBeenCalledTimes(2);
  });

  it("dapat mencoba load kembali setelah load gagal", async () => {
    const manager = new AssetManager<TestAssets>();
    let attempts = 0;

    manager.register("config", {
      load: async () => {
        attempts += 1;

        if (attempts === 1) {
          throw new Error("network error");
        }

        return "ready";
      },
    });

    await expect(manager.load("config")).rejects.toThrow("network error");
    await expect(manager.load("config")).resolves.toBe("ready");
  });

  it("menunggu load aktif lalu membersihkan asset saat dispose", async () => {
    const manager = new AssetManager<TestAssets>();
    const unload = vi.fn();
    let resolveLoad: ((value: { width: number }) => void) | undefined;

    manager.register("texture", {
      load: () => new Promise<{ width: number }>((resolve) => {
        resolveLoad = resolve;
      }),
      unload,
    });

    const loading = manager.load("texture");

await Promise.resolve();

const disposing = manager.dispose();

resolveLoad?.({ width: 256 });

    await expect(loading).resolves.toEqual({ width: 256 });
    await expect(disposing).resolves.toBeUndefined();

    expect(unload).toHaveBeenCalledWith({ width: 256 });
    await expect(manager.load("texture")).rejects.toThrow(
      "AssetManager sudah di-dispose.",
    );
  });
});
