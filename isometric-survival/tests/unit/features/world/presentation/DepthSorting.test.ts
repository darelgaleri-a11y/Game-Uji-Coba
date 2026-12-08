import { describe, expect, it } from "vitest";
import { calculateDepthFromFootPoint } from "../../../../../src/features/world/presentation/DepthSorting";

describe("DepthSorting", () => {
  it("menggunakan koordinat kaki Y sebagai dasar depth", () => {
    expect(
      calculateDepthFromFootPoint({ x: 100, y: 250 }),
    ).toBe(250);
  });

  it("menggunakan layer order hanya sebagai tie-breaker", () => {
    const base = calculateDepthFromFootPoint(
      { x: 0, y: 100 },
      0,
    );
    const raised = calculateDepthFromFootPoint(
      { x: 0, y: 100 },
      1,
    );

    expect(raised).toBeGreaterThan(base);
    expect(raised - base).toBeCloseTo(0.0001);
  });

  it("menolak foot point yang tidak valid", () => {
    expect(() =>
      calculateDepthFromFootPoint({ x: Number.NaN, y: 10 }),
    ).toThrow();
  });
});
