import { describe, expect, it } from "vitest";
import { flowFromTaughtSession } from "./taught-flow";

describe("flowFromTaughtSession", () => {
  it("builds a flow with tracked number fields and steps", () => {
    const flow = flowFromTaughtSession({
      flowName: "Supplier stock",
      pageUrl: "http://localhost:3000/demo/supplier/products/x/inventory",
      pageTitle: "Inventory",
      startedAt: "2026-08-12T10:00:00.000Z",
      steps: [
        {
          kind: "navigate",
          summary: "Opened localhost",
          url: "http://localhost:3000/demo/supplier",
          timestamp: "2026-08-12T10:00:00.000Z",
        },
        {
          kind: "click",
          summary: "Clicked “MX Master 3S”",
          accessibleName: "MX Master 3S",
          timestamp: "2026-08-12T10:00:01.000Z",
        },
        {
          kind: "extract",
          summary: "Tracked “Stock” = 37",
          selectorHint: "span.js-stock",
          accessibleName: "Stock remaining",
          nearbyLabel: "Stock remaining",
          timestamp: "2026-08-12T10:00:02.000Z",
        },
      ],
      values: [
        {
          name: "Stock",
          rawText: "37",
          selectorHint: "span.js-stock",
          accessibleName: "Stock remaining",
          nearbyLabel: "Stock remaining",
          timestamp: "2026-08-12T10:00:02.000Z",
        },
      ],
    });

    expect(flow.name).toBe("Supplier stock");
    expect(flow.domain).toBe("localhost");
    expect(flow.trackedFields).toHaveLength(1);
    expect(flow.trackedFields[0]?.latestValue).toBe(37);
    expect(flow.trackedFields[0]?.type).toBe("number");
    expect(flow.trackedFields[0]?.contract.max).toBe(500);
    expect(flow.steps).toHaveLength(3);
    expect(flow.steps[2]?.summary).toBe("Extracted “Stock”");
    expect(flow.steps[2]?.technical?.nearbyLabel).toBe("Stock remaining");
    expect(flow.lastChangeSummary).toContain("Taught");
  });
});
