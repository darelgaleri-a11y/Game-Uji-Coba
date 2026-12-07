import type Phaser from "phaser";
import { createGame } from "../../game/createGame";
import { PhaserPerformanceAdapter } from "../../platform/phaser/PhaserPerformanceAdapter";
import { createGameRuntime } from "../composition/createGameRuntime";
import type { GameRuntime } from "../../core/runtime/GameRuntime";

export interface GameApplication {
  readonly game: Phaser.Game;
  readonly runtime: GameRuntime;
  /** Resolves after core plugins have been activated. */
  readonly ready: Promise<void>;
  dispose(): Promise<void>;
}

/**
 * Application composition root: create core runtime, create Phaser, and wire
 * platform services. The core runtime itself remains independent of Phaser.
 */
export function bootstrapApplication(parent: HTMLElement): GameApplication {
  const runtime = createGameRuntime();
  const game = createGame(parent);
  const performanceAdapter = new PhaserPerformanceAdapter(
    game.events,
    runtime.performance,
  );

  // Registered after core cleanup tasks so it is removed before core disposal.
  runtime.lifecycle.register(() => performanceAdapter.dispose());

  const ready = runtime.start();
  let disposed = false;

  return {
    game,
    runtime,
    ready,
    async dispose(): Promise<void> {
      if (disposed) {
        return;
      }

      disposed = true;
      performanceAdapter.dispose();
      game.destroy(true);
      await runtime.dispose();
    },
  };
}
