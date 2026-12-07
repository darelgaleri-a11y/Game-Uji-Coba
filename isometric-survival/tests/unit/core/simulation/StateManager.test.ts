
import { describe, expect, it, vi } from "vitest";
import { StateManager } from "../../../../src/core/simulation/StateManager";

interface TestState {
  count: number;
}

describe("StateManager", () => {
  it("menyimpan initial state", () => {
    const manager = new StateManager<TestState>({
      count: 0,
    });

    expect(manager.getState()).toEqual({
      count: 0,
    });
  });

  it("memberitahu subscriber ketika state berubah", () => {
    const manager = new StateManager<TestState>({
      count: 0,
    });

    const listener = vi.fn();

    manager.subscribe(listener);

    manager.setState({ count: 1 });

    expect(listener).toHaveBeenCalledWith(
      { count: 1 },
      { count: 0 },
    );
  });

  it("mendukung immutable update", () => {
    const manager = new StateManager<TestState>({
      count: 0,
    });

    manager.update((state) => ({
      count: state.count + 1,
    }));

    expect(manager.getState().count).toBe(1);
  });

  it("dapat menghapus subscriber", () => {
    const manager = new StateManager<TestState>({
      count: 0,
    });

    const listener = vi.fn();

    const unsubscribe = manager.subscribe(listener);

    unsubscribe();

    manager.setState({ count: 1 });

    expect(listener).not.toHaveBeenCalled();
  });
});
