
import Phaser from "phaser";

export class IntegrationScene extends Phaser.Scene {
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super({
      key: "IntegrationScene",
    });
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#101820");

    this.statusText = this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2,
        "ISOMETRIC SURVIVAL\nPHASER 3.90.0 READY",
        {
          fontFamily: "Arial, sans-serif",
          fontSize: "24px",
          color: "#f8fafc",
          align: "center",
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    this.scale.on(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );

    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleShutdown,
      this,
    );
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.statusText.setPosition(
      gameSize.width / 2,
      gameSize.height / 2,
    );
  }

  private handleShutdown(): void {
    this.scale.off(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );
  }
}
