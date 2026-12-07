import { describe, expect, it } from "vitest";
import { PerformanceManager } from "../../../../src/core/performance/PerformanceManager";

describe("PerformanceManager", () => {
  it("mengembalikan snapshot kosong saat belum ada sampel", () => {
    const manager = new PerformanceManager();

    expect(manager.getSnapshot()).toMatchObject({
      fps: 0,
      frameCount: 0,
      slowFrameCount: 0,
      sampleCount: 0,
    });
  });

  it("mencatat durasi frame menggunakan clock", () => {
    let now = 100;

    const manager = new PerformanceManager({
      now: () => now,
    });

    manager.beginFrame();
    now = 116;

    expect(manager.endFrame()).toBe(16);
    expect(manager.getSnapshot().frameCount).toBe(1);
  });

  it("menghitung rata-rata, FPS, dan slow frame", () => {
    const manager = new PerformanceManager({
      targetFps: 30,
      sampleSize: 10,
    });

    manager.recordFrameTime(10);
    manager.recordFrameTime(20);
    manager.recordFrameTime(40);

    const snapshot = manager.getSnapshot();

    expect(snapshot.averageFrameTimeMs).toBeCloseTo(70 / 3);
    expect(snapshot.fps).toBeCloseTo(3000 / 70);
    expect(snapshot.slowFrameCount).toBe(1);
    expect(snapshot.p95FrameTimeMs).toBe(40);
  });

  it("membatasi sampel sesuai kapasitas", () => {
    const manager = new PerformanceManager({
      sampleSize: 2,
    });

    manager.recordFrameTime(10);
    manager.recordFrameTime(20);
    manager.recordFrameTime(50);

    const snapshot = manager.getSnapshot();

    expect(snapshot.frameCount).toBe(3);
    expect(snapshot.sampleCount).toBe(2);
    expect(snapshot.averageFrameTimeMs).toBe(35);
  });

  it("menolak endFrame tanpa beginFrame", () => {
    const manager = new PerformanceManager();

    expect(() => manager.endFrame()).toThrow(
      "beginFrame() harus dipanggil sebelum endFrame().",
    );
  });

  it("menolak durasi frame yang tidak valid", () => {
    const manager = new PerformanceManager();

    expect(() => manager.recordFrameTime(-1)).toThrow();
    expect(() => manager.recordFrameTime(Number.NaN)).toThrow();
  });

  it("reset menghapus sampel dan counter", () => {
    const manager = new PerformanceManager();

    manager.recordFrameTime(50);
    manager.reset();

    expect(manager.getSnapshot()).toMatchObject({
      frameCount: 0,
      slowFrameCount: 0,
      sampleCount: 0,
    });
  });
});
