import type { PerformanceManager } from "../../core/performance/PerformanceManager";

export interface GameLoopEventSource {
  on(eventName: string, listener: () => void): unknown;
  off(eventName: string, listener: () => void): unknown;
}

// Phaser 3 Core.Events.PRE_STEP and POST_STEP event names.
export const PHASER_PRE_STEP_EVENT = "prestep";
export const PHASER_POST_STEP_EVENT = "poststep";

/** Connects Phaser's game-step events to the framework-independent profiler. */
export class PhaserPerformanceAdapter {
  private readonly events: GameLoopEventSource;
  private readonly performance: PerformanceManager;
  private readonly onError: (error: unknown) => void;

  private frameOpen = false;
  private disposed = false;

  constructor(
    events: GameLoopEventSource,
    performance: PerformanceManager,
    onError: (error: unknown) => void = (error) => {
      console.error("[Isometric Survival] Performance sampling failed.", error);
    },
  ) {
    this.events = events;
    this.performance = performance;
    this.onError = onError;

    this.events.on(PHASER_PRE_STEP_EVENT, this.handlePreStep);
    this.events.on(PHASER_POST_STEP_EVENT, this.handlePostStep);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.frameOpen = false;

    this.events.off(PHASER_PRE_STEP_EVENT, this.handlePreStep);
    this.events.off(PHASER_POST_STEP_EVENT, this.handlePostStep);
  }

  private readonly handlePreStep = (): void => {
    if (this.disposed || this.frameOpen) {
      return;
    }

    try {
      this.performance.beginFrame();
      this.frameOpen = true;
    } catch (error) {
      this.onError(error);
    }
  };

  private readonly handlePostStep = (): void => {
    if (this.disposed || !this.frameOpen) {
      return;
    }

    this.frameOpen = false;

    try {
      this.performance.endFrame();
    } catch (error) {
      this.onError(error);
    }
  };
}
