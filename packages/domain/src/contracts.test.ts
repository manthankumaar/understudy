import { describe, expect, it } from "vitest";
import { contractAcceptingValue, validateContract } from "./contracts";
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

  it("extracts the index value from mixed label text", () => {
    const result = validateContract(
      "NIFTY 50 24,282.95 89.95 (0.37%)",
      { ...stockContract, max: 1_000_000 },
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(24282.95);
  });

  it("does not guess a ticker number from a label", () => {
    const result = validateContract("NIFTY 50", stockContract);
    expect(result.ok).toBe(false);
  });

  it("widens a contract to accept a found index value", () => {
    const next = contractAcceptingValue(stockContract, "24,282.95");
    expect(next.max).toBeGreaterThanOrEqual(24282.95);
    expect(validateContract("24,282.95", next).ok).toBe(true);
  });

  it("allows null when nullable", () => {
    const result = validateContract("", { ...stockContract, nullable: true });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeNull();
  });
});
