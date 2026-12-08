import { DEFAULT_SURVIVAL_CONFIG } from "./defaultSurvivalConfig";
import { resolveSurvivalCondition } from "./SurvivalStateMachine";
import type {
  SurvivalConfig,
  SurvivalListener,
  SurvivalState,
  SurvivalVitals,
} from "./SurvivalTypes";

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function assertFiniteNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} harus berupa angka finite dan tidak negatif.`);
  }
}

function validateConfig(config: SurvivalConfig): void {
  if (!Number.isFinite(config.tickRateHz) || config.tickRateHz <= 0) {
    throw new RangeError("tickRateHz harus lebih besar dari 0.");
  }

  const rates: readonly [string, number][] = [
    ["hungerLossPerSecond", config.hungerLossPerSecond],
    ["thirstLossPerSecond", config.thirstLossPerSecond],
    ["starvationDamagePerSecond", config.starvationDamagePerSecond],
    ["dehydrationDamagePerSecond", config.dehydrationDamagePerSecond],
    ["staminaDrainPerSecond", config.staminaDrainPerSecond],
    ["staminaRecoveryPerSecond", config.staminaRecoveryPerSecond],
    ["lowNeedThreshold", config.lowNeedThreshold],
    ["criticalHealthThreshold", config.criticalHealthThreshold],
  ];

  for (const [name, value] of rates) {
    assertFiniteNonNegative(value, name);
  }

  if (config.maxFrameDeltaMs <= 0 || config.maxCatchUpTicks <= 0) {
    throw new RangeError("Batas frame dan catch-up harus lebih besar dari 0.");
  }
}

function normalizeVitals(vitals: SurvivalVitals): SurvivalVitals {
  return {
    health: clamp(vitals.health),
    hunger: clamp(vitals.hunger),
    thirst: clamp(vitals.thirst),
    stamina: clamp(vitals.stamina),
  };
}

/**
 * Pure gameplay simulation. It has no Phaser or browser dependency.
 * Call advanceFrame with elapsed milliseconds from the application adapter.
 */
export class SurvivalSimulation {
  private readonly config: SurvivalConfig;
  private readonly listeners = new Set<SurvivalListener>();
  private currentState: SurvivalState;
  private accumulatorMs = 0;
  private isExerting = false;

  constructor(config: SurvivalConfig = DEFAULT_SURVIVAL_CONFIG) {
    validateConfig(config);
    this.config = config;

    const vitals = normalizeVitals(config.initialVitals);
    this.currentState = {
      vitals,
      condition: resolveSurvivalCondition(vitals, config),
      tick: 0,
    };
  }

  getState(): SurvivalState {
    return this.currentState;
  }

  subscribe(listener: SurvivalListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setExerting(isExerting: boolean): void {
    this.isExerting = isExerting;
  }

  /**
   * Spend stamina for a discrete action such as a dodge or heavy interaction.
   * Returns false and leaves state unchanged if stamina is insufficient.
   */
  spendStamina(amount: number): boolean {
    assertFiniteNonNegative(amount, "amount");

    if (this.currentState.condition === "dead") {
      return false;
    }

    if (this.currentState.vitals.stamina < amount) {
      return false;
    }

    this.commitVitals({
      ...this.currentState.vitals,
      stamina: clamp(this.currentState.vitals.stamina - amount),
    }, false);
    return true;
  }

  /**
   * Advances the simulation at a fixed rate.
   * Inactive application time is discarded, never accumulated as offline time.
   */
  advanceFrame(deltaMs: number, applicationActive: boolean): number {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("deltaMs harus berupa angka finite dan tidak negatif.");
    }

    if (!applicationActive || this.currentState.condition === "dead") {
      this.accumulatorMs = 0;
      return 0;
    }

    const tickDurationMs = 1000 / this.config.tickRateHz;
    const acceptedDelta = Math.min(deltaMs, this.config.maxFrameDeltaMs);
    this.accumulatorMs += acceptedDelta;

    let processedTicks = 0;
    while (
      this.accumulatorMs >= tickDurationMs &&
      processedTicks < this.config.maxCatchUpTicks
    ) {
      this.accumulatorMs -= tickDurationMs;
      this.stepOneTick();
      processedTicks += 1;
    }

    // Avoid an unbounded catch-up spiral after a long browser stall.
    if (processedTicks === this.config.maxCatchUpTicks &&
        this.accumulatorMs >= tickDurationMs) {
      this.accumulatorMs %= tickDurationMs;
    }

    return processedTicks;
  }

  reset(vitals: SurvivalVitals = this.config.initialVitals): void {
    const normalized = normalizeVitals(vitals);
    this.accumulatorMs = 0;
    this.isExerting = false;
    this.currentState = {
      vitals: normalized,
      condition: resolveSurvivalCondition(normalized, this.config),
      tick: 0,
    };
    this.notify();
  }

  private stepOneTick(): void {
    if (this.currentState.condition === "dead") {
      return;
    }

    const seconds = 1 / this.config.tickRateHz;
    const previous = this.currentState.vitals;
    const hunger = clamp(previous.hunger - this.config.hungerLossPerSecond * seconds);
    const thirst = clamp(previous.thirst - this.config.thirstLossPerSecond * seconds);

    let health = previous.health;
    if (hunger <= 0) {
      health -= this.config.starvationDamagePerSecond * seconds;
    }
    if (thirst <= 0) {
      health -= this.config.dehydrationDamagePerSecond * seconds;
    }

    const stamina = this.isExerting
      ? clamp(previous.stamina - this.config.staminaDrainPerSecond * seconds)
      : clamp(previous.stamina + this.config.staminaRecoveryPerSecond * seconds);

    this.commitVitals({ health, hunger, thirst, stamina }, true);
  }

  private commitVitals(vitals: SurvivalVitals, advanceTick: boolean): void {
    const normalized = normalizeVitals(vitals);
    this.currentState = {
      vitals: normalized,
      condition: resolveSurvivalCondition(normalized, this.config),
      tick: this.currentState.tick + (advanceTick ? 1 : 0),
    };
    this.notify();
  }

  private notify(): void {
    for (const listener of [...this.listeners]) {
      listener(this.currentState);
    }
  }
}
