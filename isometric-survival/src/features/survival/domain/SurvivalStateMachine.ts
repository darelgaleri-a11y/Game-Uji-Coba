import type {
  SurvivalCondition,
  SurvivalConfig,
  SurvivalVitals,
} from "./SurvivalTypes";

export function resolveSurvivalCondition(
  vitals: SurvivalVitals,
  config: SurvivalConfig,
): SurvivalCondition {
  if (vitals.health <= 0) {
    return "dead";
  }

  if (vitals.health <= config.criticalHealthThreshold) {
    return "critical";
  }

  const isHungry = vitals.hunger <= config.lowNeedThreshold;
  const isThirsty = vitals.thirst <= config.lowNeedThreshold;

  if (isHungry && isThirsty) {
    return "deprived";
  }

  if (isHungry) {
    return "hungry";
  }

  if (isThirsty) {
    return "thirsty";
  }

  return "healthy";
}
