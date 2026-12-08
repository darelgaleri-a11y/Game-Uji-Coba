import Phaser from "phaser";
import { PlayerController } from "../../features/player/application/PlayerController";
import type {
  PlayerCoordinatePort,
  PlayerProjectionPort,
  PlayerWorldPort,
} from "../../features/player/application/PlayerPorts";
import type { PlayerPosition } from "../../features/player/domain/Player";
import type { PlayerInteractable } from "../../features/player/domain/PlayerInteractionSystem";
import { PhaserPlayerInputAdapter } from "../../platform/phaser/player/PhaserPlayerInputAdapter";
import { PhaserPlayerView } from "../../platform/phaser/player/PhaserPlayerView";

const WORLD_SIZE = 16;
const TILE_HALF_WIDTH = 32;
const TILE_HALF_HEIGHT = 16;
const WORLD_CENTER = (WORLD_SIZE - 1) / 2;

interface PlaygroundObstacle {
  readonly id: string;
  readonly position: PlayerPosition;
  readonly radius: number;
}

class PlaygroundWorld implements PlayerWorldPort {
  private readonly obstacles: readonly PlaygroundObstacle[] = [
    { id: "rock-east", position: { x: 10.5, y: 6.5 }, radius: 0.58 },
    { id: "tree-west", position: { x: 5.5, y: 8.5 }, radius: 0.58 },
    { id: "rock-south", position: { x: 8.5, y: 11.5 }, radius: 0.58 },
  ];

  private readonly interactables: readonly PlayerInteractable[] = [
    {
      id: "campfire",
      label: "Api unggun",
      position: { x: 9.5, y: 7.5 },
    },
    {
      id: "resource-node",
      label: "Sumber daya",
      position: { x: 4.5, y: 4.5 },
    },
  ];

  canOccupy(position: PlayerPosition, radius: number): boolean {
    if (
      position.x - radius < -0.5 ||
      position.y - radius < -0.5 ||
      position.x + radius > WORLD_SIZE - 0.5 ||
      position.y + radius > WORLD_SIZE - 0.5
    ) {
      return false;
    }

    for (const obstacle of this.obstacles) {
      const deltaX = position.x - obstacle.position.x;
      const deltaY = position.y - obstacle.position.y;
      const combinedRadius = radius + obstacle.radius;

      if (
        deltaX * deltaX + deltaY * deltaY <
        combinedRadius * combinedRadius
      ) {
        return false;
      }
    }

    return true;
  }

  getInteractablesInRange(
    position: PlayerPosition,
    radius: number,
  ): readonly PlayerInteractable[] {
    const radiusSquared = radius * radius;

    return this.interactables.filter((target) => {
      const deltaX = target.position.x - position.x;
      const deltaY = target.position.y - position.y;

      return deltaX * deltaX + deltaY * deltaY <= radiusSquared;
    });
  }

  interact(_playerId: string, targetId: string): boolean {
    return this.interactables.some((target) => target.id === targetId);
  }

  getObstacles(): readonly PlaygroundObstacle[] {
    return this.obstacles;
  }

  getAllInteractables(): readonly PlayerInteractable[] {
    return this.interactables;
  }
}

/**
 * Proyeksi lokal untuk playground M4.
 * Ini bukan pengganti World/Coordinate module M3.
 */
class PlaygroundProjection
  implements PlayerProjectionPort, PlayerCoordinatePort {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  toWorldDirection(screenDirection: { readonly x: number; readonly y: number }): {
    readonly x: number;
    readonly y: number;
  } {
    // Inverse dari proyeksi tile 64x32 yang ditetapkan GDD.
    const worldX =
      screenDirection.x / (2 * TILE_HALF_WIDTH) +
      screenDirection.y / (2 * TILE_HALF_HEIGHT);
    const worldY =
      -screenDirection.x / (2 * TILE_HALF_WIDTH) +
      screenDirection.y / (2 * TILE_HALF_HEIGHT);

    return { x: worldX, y: worldY };
  }

  toScreenDirection(worldDirection: { readonly x: number; readonly y: number }): {
    readonly x: number;
    readonly y: number;
  } {
    return {
      x: (worldDirection.x - worldDirection.y) * TILE_HALF_WIDTH,
      y: (worldDirection.x + worldDirection.y) * TILE_HALF_HEIGHT,
    };
  }

  project(position: PlayerPosition): { readonly x: number; readonly y: number } {
    const relativeX = position.x - WORLD_CENTER;
    const relativeY = position.y - WORLD_CENTER;

    return {
      x: this.scene.scale.width / 2 +
        (relativeX - relativeY) * TILE_HALF_WIDTH,
      y: this.scene.scale.height / 2 +
        (relativeX + relativeY) * TILE_HALF_HEIGHT,
    };
  }
}

/**
 * Playground ini hanya adapter demonstrasi untuk menguji M4.
 * Setelah M3 tersedia di branch yang sama, PlaygroundWorld dan
 * PlaygroundProjection diganti adapter ke world/collision sebenarnya.
 */
export class PlayerPlaygroundScene extends Phaser.Scene {
  private readonly world = new PlaygroundWorld();
  private projection!: PlaygroundProjection;
  private worldGraphics!: Phaser.GameObjects.Graphics;
  private controller!: PlayerController;
  private inputAdapter!: PhaserPlayerInputAdapter;
  private playerView!: PhaserPlayerView;
  private statusText!: Phaser.GameObjects.Text;
  private helpText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: "PlayerPlaygroundScene" });
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#101820");

    this.projection = new PlaygroundProjection(this);
    this.worldGraphics = this.add.graphics().setDepth(-10);
    this.drawPlayground();

    this.controller = new PlayerController(
      {
        id: "player-1",
        spawn: { x: 7.5, y: 7.5 },
        movementSpeed: 4,
        collisionRadius: 0.22,
        interactionRadius: 1.5,
      },
      this.world,
      this.projection,
    );

    this.inputAdapter = new PhaserPlayerInputAdapter(this);
    this.playerView = new PhaserPlayerView(this, this.projection);

    this.helpText = this.add.text(
      12,
      12,
      "M4 PLAYER SYSTEM TEST\\nWASD / Arrow: bergerak   E / Space: interaksi\\nTouch: joystick kiri + tombol kanan",
      {
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        color: "#f8fafc",
        backgroundColor: "#0f172a",
        padding: { x: 8, y: 6 },
        lineSpacing: 4,
      },
    ).setScrollFactor(0).setDepth(10001);

    this.statusText = this.add.text(
      12,
      92,
      "Dekati penanda kuning untuk mencoba interaksi.",
      {
        fontFamily: "Arial, sans-serif",
        fontSize: "13px",
        color: "#fde68a",
        backgroundColor: "#0f172a",
        padding: { x: 8, y: 5 },
      },
    ).setScrollFactor(0).setDepth(10001);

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

    this.playerView.update(this.controller.getSnapshot(), 0);
  }

  override update(time: number, delta: number): void {
    const input = this.inputAdapter.readFrame();
    const player = this.controller.update(
      input.movement,
      delta / 1000,
    );

    this.playerView.update(player, time / 1000);

    if (input.interactPressed) {
      const result = this.controller.interact();

      if (result.status === "interacted") {
        this.statusText.setText(`Berhasil berinteraksi: ${result.target.label}`);
      } else if (result.status === "rejected") {
        this.statusText.setText(`Interaksi ditolak: ${result.target.label}`);
      } else {
        this.statusText.setText("Tidak ada objek dalam jangkauan.");
      }
    }
  }

  private drawPlayground(): void {
    this.worldGraphics.clear();

    for (let x = 0; x < WORLD_SIZE; x += 1) {
      for (let y = 0; y < WORLD_SIZE; y += 1) {
        const center = this.projection.project({ x, y });
        this.drawDiamond(
          center.x,
          center.y,
          TILE_HALF_WIDTH,
          TILE_HALF_HEIGHT,
          0x243746,
          0.78,
        );
      }
    }

    for (const obstacle of this.world.getObstacles()) {
      const center = this.projection.project(obstacle.position);
      this.drawDiamond(
        center.x,
        center.y,
        19,
        10,
        0x64748b,
        1,
      );
    }

    for (const target of this.world.getAllInteractables()) {
      const center = this.projection.project(target.position);
      this.worldGraphics.fillStyle(0xfbbf24, 1);
      this.worldGraphics.fillCircle(center.x, center.y - 10, 7);
      this.worldGraphics.lineStyle(2, 0x78350f, 1);
      this.worldGraphics.strokeCircle(center.x, center.y - 10, 7);
    }
  }

  private drawDiamond(
    centerX: number,
    centerY: number,
    halfWidth: number,
    halfHeight: number,
    fillColor: number,
    alpha: number,
  ): void {
    this.worldGraphics.fillStyle(fillColor, alpha);
    this.worldGraphics.lineStyle(1, 0x334155, 0.65);
    this.worldGraphics.beginPath();
    this.worldGraphics.moveTo(centerX, centerY - halfHeight);
    this.worldGraphics.lineTo(centerX + halfWidth, centerY);
    this.worldGraphics.lineTo(centerX, centerY + halfHeight);
    this.worldGraphics.lineTo(centerX - halfWidth, centerY);
    this.worldGraphics.closePath();
    this.worldGraphics.fillPath();
    this.worldGraphics.strokePath();
  }

  private handleResize(): void {
    this.drawPlayground();
    this.helpText.setPosition(12, 12);
    this.statusText.setPosition(12, 92);
  }

  private handleShutdown(): void {
    this.scale.off(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );
    this.inputAdapter.dispose();
    this.playerView.dispose();
  }
}
