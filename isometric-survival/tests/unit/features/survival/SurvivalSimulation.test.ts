import { describe, expect, it, vi } from "vitest";
import { SurvivalSimulation } from "../../../../src/features/survival/domain/SurvivalSimulation";
import { DEFAULT_SURVIVAL_CONFIG } from "../../../../src/features/survival/domain/defaultSurvivalConfig";

describe("SurvivalSimulation", () => {
  it("uses a 20 Hz fixed tick and does not update before a full tick", () => {
    const simulation = new SurvivalSimulation();
    expect(simulation.advanceFrame(49, true)).toBe(0);
    expect(simulation.getState().tick).toBe(0);
    expect(simulation.advanceFrame(1, true)).toBe(1);
    expect(simulation.getState().tick).toBe(1);
  });

  it("produces the same result for equal elapsed active time", () => {
    const first = new SurvivalSimulation();
    const second = new SurvivalSimulation();

    for (let index = 0; index < 20; index += 1) {
      first.advanceFrame(50, true);
    }
    for (let index = 0; index < 4; index += 1) {\n      second.advanceFrame(250, true);\n    }

    expect(first.getState().vitals).toEqual(second.getState().vitals);
    expect(first.getState().tick).toBe(second.getState().tick);
  });

  it("does not simulate while the application is inactive", () => {
    const simulation = new SurvivalSimulation();
    const before = simulation.getState();

    expect(simulation.advanceFrame(10_000, false)).toBe(0);
    expect(simulation.getState()).toEqual(before);
    simulation.advanceFrame(50, true);
    expect(simulation.getState().tick).toBe(1);
  });

  it("drains stamina while exerting and recovers it otherwise", () => {
    const simulation = new SurvivalSimulation();
    simulation.setExerting(true);
    simulation.advanceFrame(1000, true);
    expect(simulation.getState().vitals.stamina).toBeLessThan(100);

    simulation.setExerting(false);
    const before = simulation.getState().vitals.stamina;
    simulation.advanceFrame(1000, true);
    expect(simulation.getState().vitals.stamina).toBeGreaterThan(before);
  });

  it("spends stamina only when enough is available", () => {
    const simulation = new SurvivalSimulation();
    expect(simulation.spendStamina(30)).toBe(true);
    expect(simulation.getState().vitals.stamina).toBe(70);
    expect(simulation.spendStamina(71)).toBe(false);
    expect(simulation.getState().vitals.stamina).toBe(70);
  });

  it("applies health damage when hunger and thirst reach zero", () => {
    const config = {
      ...DEFAULT_SURVIVAL_CONFIG,
      initialVitals: { health: 100, hunger: 0, thirst: 0, stamina: 100 },
    };
    const simulation = new SurvivalSimulation(config);
    simulation.advanceFrame(1000, true);

    expect(simulation.getState().vitals.health).toBeLessThan(100);
  });

  it("stops ticking after death", () => {
    const config = {
      ...DEFAULT_SURVIVAL_CONFIG,
      initialVitals: { health: 0, hunger: 50, thirst: 50, stamina: 50 },
    };
    const simulation = new SurvivalSimulation(config);
    expect(simulation.getState().condition).toBe("dead");
    expect(simulation.advanceFrame(1000, true)).toBe(0);
  });

  it("notifies subscribers and supports unsubscribe", () => {
    const simulation = new SurvivalSimulation();
    const listener = vi.fn();
    const unsubscribe = simulation.subscribe(listener);

    simulation.advanceFrame(50, true);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    simulation.advanceFrame(50, true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid stamina cost and invalid frame delta", () => {
    const simulation = new SurvivalSimulation();
    expect(() => simulation.spendStamina(-1)).toThrow(RangeError);
    expect(() => simulation.advanceFrame(Number.NaN, true)).toThrow(RangeError);
  });
});
