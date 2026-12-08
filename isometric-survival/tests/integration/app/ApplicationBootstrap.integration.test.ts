import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createGame } from "../../../src/game/createGame";
import { bootstrapApplication } from "../../../src/app/bootstrap/bootstrapApplication";
import {
  PHASER_POST_STEP_EVENT,
  PHASER_PRE_STEP_EVENT,
} from "../../../src/platform/phaser/PhaserPerformanceAdapter";

vi.mock("../../../src/game/createGame", () => ({
  createGame: vi.fn(),
}));

class FakeGameEvents {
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

describe("Application Bootstrap integration", () => {
  let gameEvents: FakeGameEvents;
  let fakeGame: ReturnType<typeof createGame>;

  beforeEach(() => {
    gameEvents = new FakeGameEvents();

    fakeGame = {
      events: gameEvents,
      destroy: vi.fn(),
    } as unknown as ReturnType<typeof createGame>;

    vi.mocked(createGame).mockReturnValue(fakeGame);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("memulai runtime dan menghubungkan performance adapter ke game loop", async () => {
    const application = bootstrapApplication({} as HTMLElement);

    expect(createGame).toHaveBeenCalledOnce();

    await application.ready;

    expect(application.runtime.state.getState().status).toBe("running");
    expect(application.runtime.plugins.getState("example.basic")).toBe("active");

    gameEvents.emit(PHASER_PRE_STEP_EVENT);
    gameEvents.emit(PHASER_POST_STEP_EVENT);

    expect(application.runtime.performance.getSnapshot()).toMatchObject({
      frameCount: 1,
      sampleCount: 1,
    });

    await application.dispose();

    expect(fakeGame.destroy).toHaveBeenCalledOnce();
    expect(fakeGame.destroy).toHaveBeenCalledWith(true);
    expect(application.runtime.state.getState().status).toBe("disposed");
    expect(gameEvents.listenerCount(PHASER_PRE_STEP_EVENT)).toBe(0);
    expect(gameEvents.listenerCount(PHASER_POST_STEP_EVENT)).toBe(0);
  });

  it("menangani dispose berulang dan dispose yang diminta sebelum startup selesai", async () => {
    const application = bootstrapApplication({} as HTMLElement);

    await Promise.all([
      application.ready,
      application.dispose(),
      application.dispose(),
    ]);

    expect(fakeGame.destroy).toHaveBeenCalledOnce();
    expect(application.runtime.state.getState().status).toBe("disposed");
    expect(application.runtime.plugins.registeredCount).toBe(0);
    expect(gameEvents.listenerCount(PHASER_PRE_STEP_EVENT)).toBe(0);
    expect(gameEvents.listenerCount(PHASER_POST_STEP_EVENT)).toBe(0);
  });
});
