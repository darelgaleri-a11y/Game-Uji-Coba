import { describe, expect, it } from "vitest";
import { validateGameSaveData } from "../../../../src/features/save/domain/GameSaveData";
const valid = {
  player: { id: "player-1", position: { x: 1, y: 2 }, velocity: { x: 0, y: 0 }, facing: "down", motion: "idle" },
  survival: { vitals: { health: 100, hunger: 90, thirst: 80, stamina: 100 }, condition: "healthy", tick: 4 },
  inventory: { capacity: 20, slots: [{ itemId: "wood", quantity: 5 }] },
  world: { seed: "seed-1", chunkModifications: [] },
  buildings: [], resourceNodes: [], pluginState: {}, gameConfig: { quality: "low" },
};
describe("validateGameSaveData", () => {
  it("accepts a valid game snapshot", () => { expect(() => validateGameSaveData(valid)).not.toThrow(); });
  it("rejects out-of-range vitals", () => {
    const invalid = { ...valid, survival: { ...valid.survival, vitals: { ...valid.survival.vitals, hunger: 101 } } };
    expect(() => validateGameSaveData(invalid)).toThrow();
  });
  it("rejects invalid inventory quantity", () => {
    const invalid = { ...valid, inventory: { capacity: 1, slots: [{ itemId: "wood", quantity: 0 }] } };
    expect(() => validateGameSaveData(invalid)).toThrow();
  });
  it("rejects non-JSON plugin state", () => {
    const invalid = { ...valid, pluginState: { callback: () => undefined } };
    expect(() => validateGameSaveData(invalid)).toThrow();
  });
});
