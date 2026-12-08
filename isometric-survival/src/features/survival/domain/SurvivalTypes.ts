export type SurvivalCondition =
  | "healthy"
  | "hungry"
  | "thirsty"
  | "deprived"
  | "critical"
  | "dead";

export interface SurvivalVitals {
  readonly health: number;
  readonly hunger: number;
  readonly thirst: number;
  readonly stamina: number;
}

export interface SurvivalState {
  readonly vitals: SurvivalVitals;
  readonly condition: SurvivalCondition;
  readonly tick: number;
}

export interface SurvivalConfig {
  readonly tickRateHz: number;
  readonly initialVitals: SurvivalVitals;
  readonly hungerLossPerSecond: number;
  readonly thirstLossPerSecond: number;
  readonly starvationDamagePerSecond: number;
  readonly dehydrationDamagePerSecond: number;
  readonly staminaDrainPerSecond: number;
  readonly staminaRecoveryPerSecond: number;
  readonly lowNeedThreshold: number;
  readonly criticalHealthThreshold: number;
  readonly maxFrameDeltaMs: number;
  readonly maxCatchUpTicks: number;
}

export type SurvivalListener = (state: SurvivalState) => void;
