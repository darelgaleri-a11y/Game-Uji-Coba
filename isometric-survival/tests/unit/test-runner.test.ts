
import { describe, expect, it } from "vitest";

describe("M1.04 - Vitest Setup", () => {
  it("should execute tests in Node environment", () => {
    expect(typeof globalThis).toBe("object");
    expect(typeof window).toBe("undefined");
  });
});
