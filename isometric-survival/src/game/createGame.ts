import Phaser from "phaser";
import { IntegrationScene } from "./scenes/IntegrationScene";
import {
  PHASER_RUNTIME_CONTEXT_KEY,
  type PhaserRuntimeContext,
} from "../platform/phaser/PhaserRuntimeContext";

export function createGame(
  parent: HTMLElement,
  runtimeContext: PhaserRuntimeContext,
): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,

    parent,

    width: 960,
    height: 540,

    backgroundColor: "#101820",

    scene: [IntegrationScene],

    callbacks: {
      preBoot: (game) => {
        game.registry.set(
          PHASER_RUNTIME_CONTEXT_KEY,
          runtimeContext,
        );
      },
    },

    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  return new Phaser.Game(config);
}