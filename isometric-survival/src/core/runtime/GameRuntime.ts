import type { AssetManager } from "../assets/AssetManager";
import type { CoreEventMap } from "../events/CoreEventMap";
import type { TypedEventBus } from "../events/TypedEventBus";
import type { LifecycleManager } from "../lifecycle/LifecycleManager";
import type { CorePluginAPI } from "../plugins/CorePluginAPI";
import type { PluginManager } from "../plugins/PluginManager";
import type { PerformanceManager } from "../performance/PerformanceManager";
import type { StateManager } from "../simulation/StateManager";

export type RuntimeStatus =
  | "created"
  | "starting"
  | "running"
  | "stopping"
  | "stopped"
  | "failed"
  | "disposing"
  | "disposed";

export interface GameRuntimeState {
  readonly status: RuntimeStatus;
}

export type RuntimeAssets = Record<string, unknown>;

export interface GameRuntimeServices {
  readonly events: TypedEventBus<CoreEventMap>;
  readonly lifecycle: LifecycleManager;
  readonly state: StateManager<GameRuntimeState>;
  readonly plugins: PluginManager<CorePluginAPI>;
  readonly assets: AssetManager<RuntimeAssets>;
  readonly performance: PerformanceManager;
}

/**
 * Coordinates the lifecycle of core services without depending on Phaser.
 * Phaser and browser integrations belong to platform/application adapters.
 */
export class GameRuntime {
  readonly events: TypedEventBus<CoreEventMap>;
  readonly lifecycle: LifecycleManager;
  readonly state: StateManager<GameRuntimeState>;
  readonly plugins: PluginManager<CorePluginAPI>;
  readonly assets: AssetManager<RuntimeAssets>;
  readonly performance: PerformanceManager;

  private readonly now: () => number;

  private operationQueue: Promise<void> = Promise.resolve();

  private disposalPromise: Promise<void> | undefined;

  constructor(
    services: GameRuntimeServices,
    now: () => number = Date.now,
  ) {
    this.events = services.events;
    this.lifecycle = services.lifecycle;
    this.state = services.state;
    this.plugins = services.plugins;
    this.assets = services.assets;
    this.performance = services.performance;
    this.now = now;

    // LIFO cleanup: plugins first, then assets, then state subscribers.
    this.lifecycle.register(() => this.state.clearListeners());
    this.lifecycle.register(() => this.assets.dispose());
    this.lifecycle.register(() => this.plugins.dispose());
  }

  start(): Promise<void> {
    return this.enqueue(() => this.startInternal());
  }

  stop(): Promise<void> {
    return this.enqueue(() => this.stopInternal());
  }

  dispose(): Promise<void> {
    if (!this.disposalPromise) {
      this.disposalPromise = this.enqueue(() => this.disposeInternal());
    }

    return this.disposalPromise;
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const pending = this.operationQueue.then(operation, operation);
    this.operationQueue = pending.catch(() => undefined);
    return pending;
  }

  private async startInternal(): Promise<void> {
    const currentStatus = this.state.getState().status;

    if (currentStatus === "running") {
      return;
    }

    if (currentStatus === "disposing" || currentStatus === "disposed") {
      throw new Error("GameRuntime tidak dapat dimulai setelah disposal.");
    }

    if (currentStatus === "starting" || currentStatus === "stopping") {
      throw new Error(`GameRuntime sedang dalam transisi: ${currentStatus}.`);
    }

    this.state.setState({ status: "starting" });

    const activatedPluginIds: string[] = [];

    try {
      for (const pluginId of this.plugins.getRegisteredPluginIds()) {
        const pluginState = this.plugins.getState(pluginId);

        if (pluginState === "registered" || pluginState === "failed") {
          await this.plugins.activate(pluginId);
          activatedPluginIds.push(pluginId);
        }
      }

      this.state.setState({ status: "running" });
      this.events.emit("runtime:started", { at: this.now() });
    } catch (startupError) {
      const rollbackErrors: unknown[] = [];

      for (const pluginId of activatedPluginIds.reverse()) {
        try {
          await this.plugins.deactivate(pluginId);
        } catch (rollbackError) {
          rollbackErrors.push(rollbackError);
        }
      }

      this.state.setState({ status: "failed" });

      if (rollbackErrors.length > 0) {
        throw new AggregateError(
          [startupError, ...rollbackErrors],
          "Runtime gagal dimulai dan rollback plugin tidak sepenuhnya berhasil.",
        );
      }

      throw startupError;
    }
  }

  private async stopInternal(): Promise<void> {
    const currentStatus = this.state.getState().status;

    if (currentStatus === "created" || currentStatus === "stopped") {
      return;
    }

    if (currentStatus === "disposing" || currentStatus === "disposed") {
      throw new Error("GameRuntime sedang atau sudah di-dispose.");
    }

    if (currentStatus === "starting" || currentStatus === "stopping") {
      throw new Error(`GameRuntime sedang dalam transisi: ${currentStatus}.`);
    }

    this.state.setState({ status: "stopping" });

    const errors: unknown[] = [];
    const pluginIds = [...this.plugins.getRegisteredPluginIds()].reverse();

    for (const pluginId of pluginIds) {
      if (this.plugins.getState(pluginId) !== "active") {
        continue;
      }

      try {
        await this.plugins.deactivate(pluginId);
      } catch (error) {
        errors.push(error);
      }
    }

    if (errors.length > 0) {
      this.state.setState({ status: "failed" });
      throw new AggregateError(
        errors,
        "Satu atau lebih plugin gagal dihentikan.",
      );
    }

    this.state.setState({ status: "stopped" });

    try {
      this.events.emit("runtime:stopped", { at: this.now() });
    } catch (error) {
      this.state.setState({ status: "failed" });
      throw error;
    }
  }

  private async disposeInternal(): Promise<void> {
    if (this.state.getState().status === "disposed") {
      return;
    }

    const errors: unknown[] = [];
    const currentStatus = this.state.getState().status;

    if (currentStatus === "running" || currentStatus === "failed") {
      try {
        await this.stopInternal();
      } catch (error) {
        errors.push(error);
      }
    }

    this.state.setState({ status: "disposing" });

    try {
      await this.lifecycle.dispose();
    } catch (error) {
      errors.push(error);
    }

    this.state.setState({ status: "disposed" });

    try {
      this.events.emit("runtime:disposed", { at: this.now() });
    } catch (error) {
      errors.push(error);
    } finally {
      this.events.clear();
    }

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        "GameRuntime selesai di-dispose dengan satu atau lebih error cleanup.",
      );
    }
  }
}
