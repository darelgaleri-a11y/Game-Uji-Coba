
import Phaser from "phaser";
import { IntegrationScene } from "./scenes/IntegrationScene";

export function createGame(parent: HTMLElement): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,

    parent,

    width: 960,
    height: 540,

    backgroundColor: "#101820",

    scene: [IntegrationScene],

    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  return new Phaser.Game(config);
}
