import type { AssetManager } from "../../core/assets/AssetManager";
import type { LifecycleManager } from "../../core/lifecycle/LifecycleManager";
import type { RuntimeAssets } from "../../core/runtime/GameRuntime";

export const PHASER_RUNTIME_CONTEXT_KEY =
  "isometric-survival:runtime-context";

export interface PhaserRuntimeContext {
  readonly assets: AssetManager<RuntimeAssets>;
  readonly lifecycle: LifecycleManager;
}
