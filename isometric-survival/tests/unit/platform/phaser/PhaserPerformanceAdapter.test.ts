import { describe, expect, it, vi } from "vitest";
import { PerformanceManager } from "../../../../src/core/performance/PerformanceManager";
import {
  PhaserPerformanceAdapter,
  PHASER_POST_STEP_EVENT,
  PHASER_PRE_STEP_EVENT,
} from "../../../../src/platform/phaser/PhaserPerformanceAdapter";

class FakeGameLoopEvents {
  private readonly listeners = new Map<string, Set<() => void>>();

  on(eventName: string, listener: () => void): this {
    let eventListeners = this.listeners.get(eventName);

    if (!eventListeners) {
      eventListeners = new Set<() => void>();
      this.listeners.set(eventName, eventListeners);
    }

    eventListeners.add(listener);
    return this;
  }

  off(eventName: string, listener: () => void): this {
    this.listeners.get(eventName)?.delete(listener);
    return this;
  }

  emit(eventName: string): void {
    for (const listener of [...(this.listeners.get(eventName) ?? [])]) {
      listener();
    }
  }

  listenerCount(eventName: string): number {
    return this.listeners.get(eventName)?.size ?? 0;
  }
}

describe("PhaserPerformanceAdapter", () => {
  it("menghubungkan PRE_STEP dan POST_STEP ke PerformanceManager", () => {
    const events = new FakeGameLoopEvents();
    let now = 100;
    const performance = new PerformanceManager({ now: () => now });

    const adapter = new PhaserPerformanceAdapter(events, performance);

    events.emit(PHASER_PRE_STEP_EVENT);
    now = 116;
    events.emit(PHASER_POST_STEP_EVENT);

    expect(performance.getSnapshot()).toMatchObject({
      frameCount: 1,
      sampleCount: 1,
      averageFrameTimeMs: 16,
    });

    adapter.dispose();
  });

  it("menghapus listener dan aman di-dispose berulang kali", () => {
    const events = new FakeGameLoopEvents();
    const performance = new PerformanceManager();
    const adapter = new PhaserPerformanceAdapter(events, performance);

    expect(events.listenerCount(PHASER_PRE_STEP_EVENT)).toBe(1);
    expect(events.listenerCount(PHASER_POST_STEP_EVENT)).toBe(1);

    adapter.dispose();
    adapter.dispose();

    expect(events.listenerCount(PHASER_PRE_STEP_EVENT)).toBe(0);
    expect(events.listenerCount(PHASER_POST_STEP_EVENT)).toBe(0);
  });

  it("melaporkan error sampling tanpa memutus loop event", () => {
    const events = new FakeGameLoopEvents();
    const onError = vi.fn();
    const performance = new PerformanceManager({
      now: () => Number.NaN,
    });
    const adapter = new PhaserPerformanceAdapter(
      events,
      performance,
      onError,
    );

    events.emit(PHASER_PRE_STEP_EVENT);

    expect(onError).toHaveBeenCalledOnce();

    adapter.dispose();
  });
});
