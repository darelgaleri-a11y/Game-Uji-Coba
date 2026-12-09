import { AssetManager } from "../../core/assets/AssetManager";
import type { CoreEventMap } from "../../core/events/CoreEventMap";
import { TypedEventBus } from "../../core/events/TypedEventBus";
import { LifecycleManager } from "../../core/lifecycle/LifecycleManager";
import { PerformanceManager } from "../../core/performance/PerformanceManager";
import type { CorePluginAPI } from "../../core/plugins/CorePluginAPI";
import { PluginManager } from "../../core/plugins/PluginManager";
import { StateManager } from "../../core/simulation/StateManager";
import { ExamplePlugin } from "../../plugins/built-in/ExamplePlugin";
import {
  GameRuntime,
  type GameRuntimeState,
  type RuntimeAssets,
} from "../../core/runtime/GameRuntime";
import type {
  PluginPermissionPolicy,
} from "../../core/plugins/PluginPermissionPolicy";
export interface CreateGameRuntimeOptions {
  readonly log?: (message: string) => void;
  readonly now?: () => number;
  readonly targetFps?: number;
  readonly sampleSize?: number;
  readonly permissions?: PluginPermissionPolicy;
}

function defaultLog(message: string): void {
  console.info(`[Isometric Survival] ${message}`);
}

/** Composition root for all framework-independent core services. */
export function createGameRuntime(
  options: CreateGameRuntimeOptions = {},
): GameRuntime {
  const now = options.now ?? (() => Date.now());
  const events = new TypedEventBus<CoreEventMap>();
  const lifecycle = new LifecycleManager();
  const state = new StateManager<GameRuntimeState>({ status: "created" });
  const pluginApi: CorePluginAPI = {
    log: options.log ?? defaultLog,
  };

  const plugins = new PluginManager<CorePluginAPI>(
  pluginApi,
  "1.0.0",
  options.permissions,
);
  const assets = new AssetManager<RuntimeAssets>();
  const performance = new PerformanceManager({
    targetFps: options.targetFps ?? 30,
    sampleSize: options.sampleSize ?? 120,
    ...(options.now ? { now: options.now } : {}),
  });

  plugins.register(new ExamplePlugin());

  return new GameRuntime(
    {
      events,
      lifecycle,
      state,
      plugins,
      assets,
      performance,
    },
    now,
  );
}
