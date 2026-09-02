import { describe, expect, it } from "vitest";
import { validateContract } from "./contracts";
import type { ExtractionContract } from "./types";

const stockContract: ExtractionContract = {
  type: "number",
  nullable: false,
  min: 0,
  max: 500,
  mappings: {},
};

describe("validateContract", () => {
  it("accepts numbers in range", () => {
    const result = validateContract("37", stockContract);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(37);
  });

  it("quarantines sold-out text for number fields", () => {
    const result = validateContract("Sold out", stockContract);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("type_mismatch");
  });

  it("applies approved mappings", () => {
    const withMapping: ExtractionContract = {
      ...stockContract,
      mappings: { "Sold out": 0 },
    };
    const result = validateContract("Sold out", withMapping);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(0);
      expect(result.mapped).toBe(true);
    }
  });

  it("rejects out-of-range extremes", () => {
    const result = validateContract("9999", stockContract);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("out_of_range");
  });

  it("allows null when nullable", () => {
    const result = validateContract("", { ...stockContract, nullable: true });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeNull();
  });
});
