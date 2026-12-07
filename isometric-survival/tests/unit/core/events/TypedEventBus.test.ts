
import { describe, expect, it, vi } from "vitest";
import { TypedEventBus } from "../../../../src/core/events/TypedEventBus";

interface TestEvents {
  "player:moved": {
    x: number;
    y: number;
  };

  "game:paused": {
    reason: string;
  };
}

describe("TypedEventBus", () => {
  it("mengirim event kepada listener yang sesuai", () => {
    const bus = new TypedEventBus<TestEvents>();
    const listener = vi.fn();

    bus.on("player:moved", listener);

    bus.emit("player:moved", { x: 10, y: 20 });

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith({
      x: 10,
      y: 20,
    });
  });

  it("tidak mengirim event ke listener berbeda", () => {
    const bus = new TypedEventBus<TestEvents>();
    const listener = vi.fn();

    bus.on("player:moved", listener);

    bus.emit("game:paused", {
      reason: "manual",
    });

    expect(listener).not.toHaveBeenCalled();
  });

  it("dapat menghapus listener", () => {
    const bus = new TypedEventBus<TestEvents>();
    const listener = vi.fn();

    const unsubscribe = bus.on("player:moved", listener);

    unsubscribe();

    bus.emit("player:moved", { x: 1, y: 2 });

    expect(listener).not.toHaveBeenCalled();
    expect(bus.listenerCount("player:moved")).toBe(0);
  });
});
