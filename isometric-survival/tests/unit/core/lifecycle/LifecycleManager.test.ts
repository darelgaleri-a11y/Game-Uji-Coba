
import { describe, expect, it, vi } from "vitest";
import { LifecycleManager } from "../../../../src/core/lifecycle/LifecycleManager";

describe("LifecycleManager", () => {
  it("menjalankan cleanup dalam urutan terbalik", async () => {
    const lifecycle = new LifecycleManager();
    const calls: string[] = [];

    lifecycle.register(() => {
      calls.push("first");
    });

    lifecycle.register(() => {
      calls.push("second");
    });

    await lifecycle.dispose();

    expect(calls).toEqual([
      "second",
      "first",
    ]);
  });

  it("tidak menjalankan cleanup dua kali", async () => {
    const lifecycle = new LifecycleManager();
    const cleanup = vi.fn();

    lifecycle.register(cleanup);

    await lifecycle.dispose();
    await lifecycle.dispose();

    expect(cleanup).toHaveBeenCalledOnce();
  });

  it("tetap menjalankan cleanup lain ketika satu cleanup gagal", async () => {
    const lifecycle = new LifecycleManager();
    const cleanup = vi.fn();

    lifecycle.register(cleanup);

    lifecycle.register(() => {
      throw new Error("Cleanup error");
    });

    await expect(lifecycle.dispose()).rejects.toThrow(
      "Satu atau lebih proses cleanup gagal.",
    );

    expect(cleanup).toHaveBeenCalledOnce();
    expect(lifecycle.isDisposed).toBe(true);
  });

  it("menolak registrasi setelah disposal", async () => {
    const lifecycle = new LifecycleManager();

    await lifecycle.dispose();

    expect(() => {
      lifecycle.register(() => undefined);
    }).toThrow();
  });
});
