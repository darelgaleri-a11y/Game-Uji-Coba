import { afterEach, describe, expect, it, vi } from "vitest";
import { AutosaveController } from "../../../../src/core/persistence/AutosaveController";
afterEach(() => vi.useRealTimers());

describe("AutosaveController", () => {
  it("runs at interval and stops on dispose", async () => {
    vi.useFakeTimers();
    const save = vi.fn(async () => undefined);
    const autosave = new AutosaveController(save, { intervalMs: 1000 });
    autosave.start(); await vi.advanceTimersByTimeAsync(3000);
    expect(save).toHaveBeenCalledTimes(3);
    autosave.dispose(); await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenCalledTimes(3);
  });
  it("prevents overlapping saves", async () => {
    let finish: (() => void) | undefined;
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const autosave = new AutosaveController(save);
    const pending = autosave.saveNow(); await autosave.saveNow();
    expect(save).toHaveBeenCalledTimes(1);
    finish?.(); await pending; autosave.dispose();
  });
  it("does not save after disposal", async () => {
    const save = vi.fn(async () => undefined);
    const autosave = new AutosaveController(save); autosave.dispose();
    await autosave.saveNow(); expect(save).not.toHaveBeenCalled();
  });
});
