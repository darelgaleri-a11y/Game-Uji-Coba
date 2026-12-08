import Phaser from "phaser";
import type {
  FacingDirection,
  PlayerSnapshot,
} from "../../../features/player/domain/Player";
import type { PlayerProjectionPort } from "../../../features/player/application/PlayerPorts";

const FACING_OFFSETS: Record<
  FacingDirection,
  { readonly x: number; readonly y: number }
> = {
  up: { x: 0, y: -1 },
  "up-right": { x: 1, y: -1 },
  right: { x: 1, y: 0 },
  "down-right": { x: 1, y: 1 },
  down: { x: 0, y: 1 },
  "down-left": { x: -1, y: 1 },
  left: { x: -1, y: 0 },
  "up-left": { x: -1, y: -1 },
};

/**
 * View sementara berbasis primitive Phaser.
 * Ketika asset karakter final tersedia, bagian visual dapat diganti
 * dengan sprite/atlas tanpa mengubah Player domain atau controller.
 */
export class PhaserPlayerView {
  private readonly container: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly body: Phaser.GameObjects.Ellipse;
  private readonly directionMarker: Phaser.GameObjects.Arc;
  private readonly projection: PlayerProjectionPort;

  constructor(
    scene: Phaser.Scene,
    projection: PlayerProjectionPort,
  ) {
    this.projection = projection;

    this.shadow = scene.add.ellipse(0, 0, 25, 9, 0x000000, 0.3);
    this.body = scene.add.ellipse(0, -14, 16, 22, 0x38bdf8, 1);
    this.directionMarker = scene.add.circle(0, -24, 3, 0xf8fafc, 1);

    this.container = scene.add.container(0, 0, [
      this.shadow,
      this.body,
      this.directionMarker,
    ]);
  }

  update(state: PlayerSnapshot, elapsedSeconds: number): void {
    const screen = this.projection.project(state.position);
    const bob = state.motion === "walking"
      ? Math.sin(elapsedSeconds * 14) * 2
      : 0;
    const facing = FACING_OFFSETS[state.facing];

    this.container.setPosition(screen.x, screen.y);
    this.container.setDepth(screen.y);

    this.body.setPosition(0, -14 + bob);
    this.directionMarker.setPosition(
      facing.x * 7,
      -14 + bob + facing.y * 7,
    );

    this.shadow.setScale(
      state.motion === "walking" ? 0.92 : 1,
      1,
    );
  }

  dispose(): void {
    this.container.destroy(true);
  }
}
