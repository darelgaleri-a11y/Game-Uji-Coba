import { describe, expect, it } from "vitest";
import { resolveSurvivalCondition } from "../../../../src/features/survival/domain/SurvivalStateMachine";
import { DEFAULT_SURVIVAL_CONFIG } from "../../../../src/features/survival/domain/defaultSurvivalConfig";

describe("resolveSurvivalCondition", () => {
  it("prioritizes dead over every other condition", () => {
    expect(resolveSurvivalCondition(
      { health: 0, hunger: 0, thirst: 0, stamina: 0 },
      DEFAULT_SURVIVAL_CONFIG,
    )).toBe("dead");
  });

  it("returns critical when health is at or below the critical threshold", () => {
    expect(resolveSurvivalCondition(
      { health: 25, hunger: 100, thirst: 100, stamina: 100 },
      DEFAULT_SURVIVAL_CONFIG,
    )).toBe("critical");
  });

  it("distinguishes hunger, thirst, and combined deprivation", () => {
    expect(resolveSurvivalCondition(
      { health: 100, hunger: 20, thirst: 100, stamina: 100 },
      DEFAULT_SURVIVAL_CONFIG,
    )).toBe("hungry");
    expect(resolveSurvivalCondition(
      { health: 100, hunger: 100, thirst: 20, stamina: 100 },
      DEFAULT_SURVIVAL_CONFIG,
    )).toBe("thirsty");
    expect(resolveSurvivalCondition(
      { health: 100, hunger: 20, thirst: 20, stamina: 100 },
      DEFAULT_SURVIVAL_CONFIG,
    )).toBe("deprived");
  });
});
