import type Phaser from "phaser";

import { createGame } from "../../game/createGame";
import { PhaserPerformanceAdapter } from "../../platform/phaser/PhaserPerformanceAdapter";

import { createGameRuntime } from "../composition/createGameRuntime";
import type { GameRuntime } from "../../core/runtime/GameRuntime";

export interface GameApplication {
  readonly game: Phaser.Game;
  readonly runtime: GameRuntime;
  readonly ready: Promise<void>;

  dispose(): Promise<void>;
}

export function bootstrapApplication(
  parent: HTMLElement,
): GameApplication {
  const runtime = createGameRuntime();

  const game = createGame(parent, {
    assets: runtime.assets,
    lifecycle: runtime.lifecycle,
  });

  const performanceAdapter = new PhaserPerformanceAdapter(
    game.events,
    runtime.performance,
  );

  runtime.lifecycle.register(
    () => performanceAdapter.dispose(),
  );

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

      try {
        await runtime.dispose();
      } finally {
        performanceAdapter.dispose();
        game.destroy(true);
      }
    },
  };
}