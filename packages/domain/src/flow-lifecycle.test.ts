import { describe, expect, it } from "vitest";
import { nextRunAfterResume, statusAfterResume } from "./flow-lifecycle";
import type { Flow, TrackedField } from "./types";

function field(status: TrackedField["status"]): TrackedField {
  return {
    id: `field_${status}`,
    name: status,
    type: "number",
    latestValue: 1,
    previousValue: 1,
    freshness: "fresh",
    updatedAt: "2026-09-16T00:00:00.000Z",
    expectedCadence: "daily",
    status,
    contract: {
      type: "number",
      nullable: false,
      mappings: {},
    },
  };
}

function flow(fields: TrackedField["status"][]): Pick<Flow, "trackedFields"> {
  return { trackedFields: fields.map(field) };
}

describe("statusAfterResume", () => {
  it("restores the worst field status", () => {
    expect(statusAfterResume(flow(["healthy", "quarantined"]))).toBe("quarantined");
    expect(statusAfterResume(flow(["needs_attention", "stale"]))).toBe(
      "needs_attention",
    );
    expect(statusAfterResume(flow(["recovered"]))).toBe("recovered");
    expect(statusAfterResume(flow(["healthy"]))).toBe("healthy");
  });
});

describe("nextRunAfterResume", () => {
  it("returns null for manual cadence", () => {
    expect(
      nextRunAfterResume({
        cadence: "manual",
        timezone: "UTC",
        onlyWhileChromeOpen: true,
      }),
    ).toBeNull();
  });

  it("schedules the next hour for hourly cadence", () => {
    const from = new Date("2026-09-16T10:15:00");
    const next = nextRunAfterResume(
      {
        cadence: "hourly",
        timezone: "UTC",
        onlyWhileChromeOpen: true,
      },
      from,
    );
    expect(next?.toISOString()).toBe(new Date("2026-09-16T11:00:00").toISOString());
  });
});
