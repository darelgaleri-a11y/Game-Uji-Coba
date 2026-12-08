import Phaser from "phaser";
import heroAssetUrl from "../../assets/hero.png";

import { PhaserAssetAdapter } from "../../platform/phaser/PhaserAssetAdapter";
import { createPhaserSceneAssetHost } from "../../platform/phaser/createPhaserSceneAssetHost";

import {
  PHASER_RUNTIME_CONTEXT_KEY,
  type PhaserRuntimeContext,
} from "../../platform/phaser/PhaserRuntimeContext";

function hasFunctionMember(
  value: unknown,
  member: string,
): boolean {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return typeof candidate[member] === "function";
}

function isPhaserRuntimeContext(
  value: unknown,
): value is PhaserRuntimeContext {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  const assets = candidate["assets"];
  const lifecycle = candidate["lifecycle"];

  return (
    hasFunctionMember(assets, "register") &&
    hasFunctionMember(assets, "load") &&
    hasFunctionMember(assets, "dispose") &&
    hasFunctionMember(lifecycle, "register") &&
    hasFunctionMember(lifecycle, "dispose")
  );
}

export class IntegrationScene extends Phaser.Scene {
  private statusText!: Phaser.GameObjects.Text;

  private assetStatusText!: Phaser.GameObjects.Text;

  private heroImage: Phaser.GameObjects.Image | undefined;

  private assetAdapter: PhaserAssetAdapter<Phaser.Textures.Texture> | undefined;

  private unregisterAssetCleanup: (() => void) | undefined;

  private sceneIsShuttingDown = false;

  constructor() {
    super({
      key: "IntegrationScene",
    });
  }

  create(): void {
    this.sceneIsShuttingDown = false;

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

    this.assetStatusText = this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2 + 45,
        "ASSET: LOADING",
        {
          fontFamily: "Arial, sans-serif",
          fontSize: "14px",
          color: "#94a3b8",
          align: "center",
        },
      )
      .setOrigin(0.5);

    const runtimeContext = this.getRuntimeContext();

    const adapter = new PhaserAssetAdapter(
      createPhaserSceneAssetHost(this),
      runtimeContext.assets,
    );

    this.assetAdapter = adapter;

    adapter.registerImage(
      "integration.hero",
      heroAssetUrl,
    );

    this.unregisterAssetCleanup =
      runtimeContext.lifecycle.register(() => adapter.dispose());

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

    void runtimeContext.assets
      .load("integration.hero")
      .then(() => {
        if (this.sceneIsShuttingDown) {
          return;
        }

        this.assetStatusText.setText("ASSET: READY");

        this.heroImage = this.add
          .image(
            this.scale.width / 2,
            this.scale.height / 2 + 100,
            "integration.hero",
          )
          .setDisplaySize(64, 64);
      })
      .catch((error: unknown) => {
        if (this.sceneIsShuttingDown) {
          return;
        }

        this.assetStatusText.setText("ASSET: FAILED");

        console.error(
          "[Isometric Survival] Hero asset loading failed.",
          error,
        );
      });
  }

  private getRuntimeContext(): PhaserRuntimeContext {
    const context: unknown = this.registry.get(
      PHASER_RUNTIME_CONTEXT_KEY,
    );

    if (!isPhaserRuntimeContext(context)) {
      throw new Error(
        "Phaser Runtime Context tidak ditemukan atau tidak valid.",
      );
    }

    return context;
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.statusText.setPosition(
      gameSize.width / 2,
      gameSize.height / 2,
    );

    this.assetStatusText.setPosition(
      gameSize.width / 2,
      gameSize.height / 2 + 45,
    );

    this.heroImage?.setPosition(
      gameSize.width / 2,
      gameSize.height / 2 + 100,
    );
  }

  private handleShutdown(): void {
    this.sceneIsShuttingDown = true;

    this.assetAdapter?.dispose();
    this.assetAdapter = undefined;

    this.unregisterAssetCleanup?.();
    this.unregisterAssetCleanup = undefined;

    this.scale.off(
      Phaser.Scale.Events.RESIZE,
      this.handleResize,
      this,
    );
  }
}