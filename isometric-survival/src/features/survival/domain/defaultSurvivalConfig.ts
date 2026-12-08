import type { SurvivalConfig } from "./SurvivalTypes";

export const DEFAULT_SURVIVAL_CONFIG: SurvivalConfig = {
  tickRateHz: 20,
  initialVitals: {
    health: 100,
    hunger: 100,
    thirst: 100,
    stamina: 100,
  },
  // Tuning awal/provisional. Nilai dapat diseimbangkan setelah playtest.
  hungerLossPerSecond: 0.02,
  thirstLossPerSecond: 0.035,
  starvationDamagePerSecond: 1,
  dehydrationDamagePerSecond: 2,
  staminaDrainPerSecond: 12,
  staminaRecoveryPerSecond: 8,
  lowNeedThreshold: 20,
  criticalHealthThreshold: 25,
  maxFrameDeltaMs: 250,
  maxCatchUpTicks: 5,
};
