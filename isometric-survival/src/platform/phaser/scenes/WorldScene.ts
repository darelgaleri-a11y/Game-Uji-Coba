import Phaser from "phaser";
import { ChunkManager } from "../../../features/world/application/ChunkManager";
import {
  chunkKey,
  tileToChunk,
} from "../../../features/world/domain/ChunkCoordinates";
import { ChunkGenerator } from "../../../features/world/domain/ChunkGenerator";
import { DEFAULT_WORLD_CONFIG } from "../../../features/world/domain/WorldConfig";
import {
  tileToWorld,
  worldToTile,
} from "../../../features/world/domain/IsometricCoordinates";
import { PhaserChunkRenderer } from "../tilemaps/PhaserChunkRenderer";

export class WorldScene extends Phaser.Scene {
  private chunkManager: ChunkManager | undefined;
  private chunkRenderer: PhaserChunkRenderer | undefined;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | undefined;
  private statusText: Phaser.GameObjects.Text | undefined;

  private activeCenterKey: string | undefined;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor() {
    super({ key: "WorldScene" });
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#101820");

    const generator = new ChunkGenerator(
      DEFAULT_WORLD_CONFIG.seed,
      DEFAULT_WORLD_CONFIG.chunkSize,
    );

    this.chunkManager = new ChunkManager(generator, {
      activeRadius: DEFAULT_WORLD_CONFIG.activeChunkRadius,
    });

    this.chunkRenderer = new PhaserChunkRenderer(
      this,
      DEFAULT_WORLD_CONFIG.tileSize,
    );

    const initialTile = DEFAULT_WORLD_CONFIG.chunkSize / 2;
    const initialWorld = tileToWorld(
      initialTile,
      initialTile,
      DEFAULT_WORLD_CONFIG.tileSize,
    );

    this.cameras.main.setZoom(1);
    this.cameras.main.centerOn(initialWorld.x, initialWorld.y);

    this.cursors = this.input.keyboard?.createCursorKeys();

    this.add
      .text(
        16,
        14,
        "ISOMETRIC SURVIVAL  |  M3 WORLD",
        {
          fontFamily: "Arial, sans-serif",
          fontSize: "16px",
          color: "#f8fafc",
          backgroundColor: "#101820cc",
          padding: { x: 8, y: 5 },
        },
      )
      .setScrollFactor(0)
      .setDepth(100000);

    this.statusText = this.add
      .text(16, 46, "", {
        fontFamily: "Arial, sans-serif",
        fontSize: "12px",
        color: "#d6e4d1",
        backgroundColor: "#101820cc",
        padding: { x: 8, y: 5 },
      })
      .setScrollFactor(0)
      .setDepth(100000);

    this.add
      .text(
        16,
        76,
        "PAN: arrow keys / drag  |  ZOOM: mouse wheel",
        {
          fontFamily: "Arial, sans-serif",
          fontSize: "11px",
          color: "#cbd5e1",
          backgroundColor: "#101820cc",
          padding: { x: 8, y: 5 },
        },
      )
      .setScrollFactor(0)
      .setDepth(100000);

    this.bindCameraInput();
    this.refreshChunks(true);

    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleShutdown,
      this,
    );
  }

  override update(_time: number, delta: number): void {
    const camera = this.cameras.main;
    const cursors = this.cursors;

    if (cursors) {
      const speed = (420 * delta) / (1000 * camera.zoomX);

      if (cursors.left.isDown) {
        camera.scrollX -= speed;
      }

      if (cursors.right.isDown) {
        camera.scrollX += speed;
      }

      if (cursors.up.isDown) {
        camera.scrollY -= speed;
      }

      if (cursors.down.isDown) {
        camera.scrollY += speed;
      }
    }

    this.refreshChunks();
  }

  private bindCameraInput(): void {
    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      this.handlePointerDown,
      this,
    );

    this.input.on(
      Phaser.Input.Events.POINTER_MOVE,
      this.handlePointerMove,
      this,
    );

    this.input.on(
      Phaser.Input.Events.POINTER_UP,
      this.handlePointerUp,
      this,
    );

    this.input.on(
      Phaser.Input.Events.POINTER_UP_OUTSIDE,
      this.handlePointerUp,
      this,
    );

    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      this.handleWheel,
      this,
    );
  }

  private refreshChunks(force = false): void {
    const manager = this.chunkManager;
    const renderer = this.chunkRenderer;

    if (!manager || !renderer) {
      return;
    }

    const camera = this.cameras.main;
    const worldCenterX =
      camera.scrollX + camera.width / (2 * camera.zoomX);
    const worldCenterY =
      camera.scrollY + camera.height / (2 * camera.zoomY);

    const centerTile = worldToTile(
      worldCenterX,
      worldCenterY,
      DEFAULT_WORLD_CONFIG.tileSize,
    );

    const centerChunk = tileToChunk(
      centerTile.x,
      centerTile.y,
      DEFAULT_WORLD_CONFIG.chunkSize,
    );

    const nextCenterKey = chunkKey(centerChunk.x, centerChunk.y);

    if (!force && nextCenterKey === this.activeCenterKey) {
      return;
    }

    const update = manager.updateAroundTile(
      centerTile.x,
      centerTile.y,
    );

    for (const coordinate of update.unloaded) {
      renderer.unloadChunk(coordinate.x, coordinate.y);
    }

    for (const chunk of update.loaded) {
      renderer.renderChunk(chunk);
    }

    this.activeCenterKey = nextCenterKey;

    this.statusText?.setText(
      `Active chunks: ${manager.loadedChunkCount}  |  Center: ${centerChunk.x}, ${centerChunk.y}  |  Seed: ${DEFAULT_WORLD_CONFIG.seed}`,
    );
  }

  private readonly handlePointerDown = (
    pointer: Phaser.Input.Pointer,
  ): void => {
    this.dragging = true;
    this.lastPointerX = pointer.x;
    this.lastPointerY = pointer.y;
  };

  private readonly handlePointerMove = (
    pointer: Phaser.Input.Pointer,
  ): void => {
    if (!this.dragging || !pointer.isDown) {
      return;
    }

    const deltaX = pointer.x - this.lastPointerX;
    const deltaY = pointer.y - this.lastPointerY;
    const camera = this.cameras.main;

    camera.scrollX -= deltaX / camera.zoomX;
    camera.scrollY -= deltaY / camera.zoomY;

    this.lastPointerX = pointer.x;
    this.lastPointerY = pointer.y;
  };

  private readonly handlePointerUp = (): void => {
    this.dragging = false;
  };

  private readonly handleWheel = (
    _pointer: Phaser.Input.Pointer,
    _currentlyOver: Phaser.GameObjects.GameObject[],
    _deltaX: number,
    deltaY: number,
    _deltaZ: number,
  ): void => {
    const nextZoom = Phaser.Math.Clamp(
      this.cameras.main.zoomX - deltaY * 0.001,
      0.65,
      1.5,
    );

    this.cameras.main.setZoom(nextZoom);
  };

  private readonly handleShutdown = (): void => {
    this.input.off(
      Phaser.Input.Events.POINTER_DOWN,
      this.handlePointerDown,
      this,
    );

    this.input.off(
      Phaser.Input.Events.POINTER_MOVE,
      this.handlePointerMove,
      this,
    );

    this.input.off(
      Phaser.Input.Events.POINTER_UP,
      this.handlePointerUp,
      this,
    );

    this.input.off(
      Phaser.Input.Events.POINTER_UP_OUTSIDE,
      this.handlePointerUp,
      this,
    );

    this.input.off(
      Phaser.Input.Events.POINTER_WHEEL,
      this.handleWheel,
      this,
    );

    this.chunkRenderer?.dispose();
    this.chunkManager?.unloadAll();

    this.chunkRenderer = undefined;
    this.chunkManager = undefined;
    this.cursors = undefined;
    this.statusText = undefined;
    this.activeCenterKey = undefined;
    this.dragging = false;
  };
}
