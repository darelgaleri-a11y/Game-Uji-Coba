import Phaser from "phaser";
import type { PlayerVector } from "../../../features/player/domain/Player";

export interface PhaserPlayerInputFrame {
  readonly movement: PlayerVector;
  readonly interactPressed: boolean;
}

/**
 * Phaser adapter untuk keyboard dan virtual joystick sentuh.
 * Movement yang dihasilkan masih berupa arah layar; PlayerController
 * mengubahnya ke koordinat grid isometrik.
 */
export class PhaserPlayerInputAdapter {
  private readonly scene: Phaser.Scene;
  private readonly graphics: Phaser.GameObjects.Graphics;

  private upKey: Phaser.Input.Keyboard.Key | undefined;
  private downKey: Phaser.Input.Keyboard.Key | undefined;
  private leftKey: Phaser.Input.Keyboard.Key | undefined;
  private rightKey: Phaser.Input.Keyboard.Key | undefined;
  private upArrowKey: Phaser.Input.Keyboard.Key | undefined;
  private downArrowKey: Phaser.Input.Keyboard.Key | undefined;
  private leftArrowKey: Phaser.Input.Keyboard.Key | undefined;
  private rightArrowKey: Phaser.Input.Keyboard.Key | undefined;
  private interactKey: Phaser.Input.Keyboard.Key | undefined;
  private spaceKey: Phaser.Input.Keyboard.Key | undefined;

  private joystickCenterX = 76;
  private joystickCenterY = 76;
  private readonly joystickRadius = 48;
  private actionCenterX = 0;
  private actionCenterY = 0;

  private joystickPointerId: number | null = null;
  private touchX = 0;
  private touchY = 0;
  private interactRequested = false;
  private disposed = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    const keyboard = scene.input.keyboard;

    if (keyboard) {
      this.upKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.downKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.leftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.rightKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.interactKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

      // Arrow keys menjadi alternatif WASD.
      this.upArrowKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.downArrowKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
      this.leftArrowKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.rightArrowKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    }

    this.graphics = scene.add.graphics()
      .setScrollFactor(0)
      .setDepth(10000);

    this.scene.input.on("pointerdown", this.handlePointerDown, this);
    this.scene.input.on("pointermove", this.handlePointerMove, this);
    this.scene.input.on("pointerup", this.handlePointerUp, this);
    this.scene.scale.on(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );

    this.handleResize();
  }

  readFrame(): PhaserPlayerInputFrame {
    if (this.disposed) {
      return {
        movement: { x: 0, y: 0 },
        interactPressed: false,
      };
    }

    const up = this.isDown(this.upKey) || this.isDown(this.upArrowKey);
    const down = this.isDown(this.downKey) || this.isDown(this.downArrowKey);
    const left = this.isDown(this.leftKey) || this.isDown(this.leftArrowKey);
    const right = this.isDown(this.rightKey) || this.isDown(this.rightArrowKey);

    let x = Number(right) - Number(left) + this.touchX;
    let y = Number(down) - Number(up) + this.touchY;

    const magnitude = Math.hypot(x, y);

    if (magnitude > 1) {
      x /= magnitude;
      y /= magnitude;
    }

    const interactPressed =
      this.interactRequested ||
      this.justPressed(this.interactKey) ||
      this.justPressed(this.spaceKey);

    this.interactRequested = false;

    return {
      movement: { x, y },
      interactPressed,
    };
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.scene.input.off("pointerdown", this.handlePointerDown, this);
    this.scene.input.off("pointermove", this.handlePointerMove, this);
    this.scene.input.off("pointerup", this.handlePointerUp, this);
    this.scene.scale.off(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );

    this.graphics.destroy();
  }

  private isDown(
    key: Phaser.Input.Keyboard.Key | undefined,
  ): boolean {
    return key?.isDown ?? false;
  }

  private justPressed(
    key: Phaser.Input.Keyboard.Key | undefined,
  ): boolean {
    return key
      ? Phaser.Input.Keyboard.JustDown(key)
      : false;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const actionDistance = Math.hypot(
      pointer.x - this.actionCenterX,
      pointer.y - this.actionCenterY,
    );

    if (actionDistance <= 34) {
      this.interactRequested = true;
      return;
    }

    const joystickDistance = Math.hypot(
      pointer.x - this.joystickCenterX,
      pointer.y - this.joystickCenterY,
    );

    if (
      joystickDistance <= this.joystickRadius * 1.8 &&
      this.joystickPointerId === null
    ) {
      this.joystickPointerId = pointer.id;
      this.updateTouchVector(pointer);
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.joystickPointerId) {
      return;
    }

    this.updateTouchVector(pointer);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.joystickPointerId) {
      return;
    }

    this.joystickPointerId = null;
    this.touchX = 0;
    this.touchY = 0;
    this.drawControls();
  }

  private updateTouchVector(pointer: Phaser.Input.Pointer): void {
    let deltaX = pointer.x - this.joystickCenterX;
    let deltaY = pointer.y - this.joystickCenterY;
    const magnitude = Math.hypot(deltaX, deltaY);

    if (magnitude > this.joystickRadius) {
      const scale = this.joystickRadius / magnitude;
      deltaX *= scale;
      deltaY *= scale;
    }

    this.touchX = deltaX / this.joystickRadius;
    this.touchY = deltaY / this.joystickRadius;

    this.drawControls();
  }

  private handleResize(): void {
    this.joystickCenterX = 76;
    this.joystickCenterY = this.scene.scale.height - 76;
    this.actionCenterX = this.scene.scale.width - 76;
    this.actionCenterY = this.scene.scale.height - 76;
    this.drawControls();
  }

  private drawControls(): void {
    this.graphics.clear();

    this.graphics.fillStyle(0x0f172a, 0.58);
    this.graphics.fillCircle(
      this.joystickCenterX,
      this.joystickCenterY,
      this.joystickRadius,
    );
    this.graphics.lineStyle(2, 0xcbd5e1, 0.72);
    this.graphics.strokeCircle(
      this.joystickCenterX,
      this.joystickCenterY,
      this.joystickRadius,
    );

    this.graphics.fillStyle(0x38bdf8, 0.92);
    this.graphics.fillCircle(
      this.joystickCenterX + this.touchX * this.joystickRadius,
      this.joystickCenterY + this.touchY * this.joystickRadius,
      17,
    );

    this.graphics.fillStyle(0x0f172a, 0.72);
    this.graphics.fillCircle(
      this.actionCenterX,
      this.actionCenterY,
      30,
    );
    this.graphics.lineStyle(2, 0xf8fafc, 0.9);
    this.graphics.strokeCircle(
      this.actionCenterX,
      this.actionCenterY,
      30,
    );
    this.graphics.fillStyle(0xf8fafc, 1);
    this.graphics.fillCircle(
      this.actionCenterX,
      this.actionCenterY,
      6,
    );
  }
}
