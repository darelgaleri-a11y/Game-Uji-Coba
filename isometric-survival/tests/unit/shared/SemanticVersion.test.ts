import { describe, expect, it } from "vitest";
import {
  compareSemanticVersions,
  isValidSemanticVersion,
} from "../../../src/shared/utilities/SemanticVersion";

describe("SemanticVersion", () => {
  it("accepts semantic versions and rejects malformed versions", () => {
    expect(isValidSemanticVersion("1.2.3")).toBe(true);
    expect(isValidSemanticVersion("1.2.3-beta.1")).toBe(true);
    expect(isValidSemanticVersion("01.2.3")).toBe(false);
    expect(isValidSemanticVersion("1.2")).toBe(false);
  });

  it("compares stable and prerelease versions", () => {
    expect(compareSemanticVersions("1.1.0", "1.0.9")).toBe(1);
    expect(compareSemanticVersions("1.0.0", "1.0.0-beta.2")).toBe(1);
    expect(compareSemanticVersions("1.0.0-beta.2", "1.0.0-beta.10")).toBe(-1);
    expect(compareSemanticVersions("2.0.0", "2.0.0")).toBe(0);
  });
});
