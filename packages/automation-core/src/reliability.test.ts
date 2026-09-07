import { describe, expect, it } from "vitest";
import { runReliabilitySuite } from "./reliability";

describe("runReliabilitySuite", () => {
  it("keeps silent wrong values at zero", async () => {
    const summary = await runReliabilitySuite();
    expect(summary.total).toBeGreaterThan(0);
    expect(summary.silentWrong).toBe(0);
    expect(summary.correctRefusalRate).toBe(1);
    expect(summary.mutationSurvival).toBeGreaterThan(0.7);
  });
});
