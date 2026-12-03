import { describe, expect, it } from "vitest";
import { DEMO_FLOWS } from "@understudy/domain";
import type { TrackedField } from "@understudy/domain";
import { extractTrackedField } from "./extract";
import { rankCandidates, resolveTarget, scoreCandidate } from "./recovery";
import { applyRunToFlow, deriveRunStatus } from "./run-builder";
import { DemoAutomationEngine } from "./demo/engine";
import { buildSupplierPage } from "./demo/scenarios";
import type { ExtractedResult, Run } from "@understudy/domain";

const stockField = DEMO_FLOWS[0].trackedFields[0] as TrackedField;

describe("extractTrackedField", () => {
  it("accepts a valid number", () => {
    const result = extractTrackedField({
      field: stockField,
      raw: "37",
      find: {
        element: {
          id: "1",
          text: "37",
          nearbyLabel: "Stock remaining",
        },
        recovered: false,
      },
    });
    expect(result.status).toBe("ok");
    expect(result.value).toBe(37);
  });

  it("quarantines sold-out text", () => {
    const result = extractTrackedField({
      field: stockField,
      raw: "Sold out",
      find: {
        element: { id: "1", text: "Sold out", nearbyLabel: "Stock remaining" },
        recovered: false,
      },
    });
    expect(result.status).toBe("quarantined");
    expect(result.value).toBeNull();
    expect(result.violation?.foundRaw).toBe("Sold out");
  });

  it("extracts an index value from mixed card text", () => {
    const field: TrackedField = {
      ...stockField,
      contract: { ...stockField.contract, max: 1_000_000 },
    };
    const result = extractTrackedField({
      field,
      raw: "NIFTY BANK 55,012.40 -42.50 (-0.08%)",
      find: {
        element: {
          id: "1",
          text: "NIFTY BANK 55,012.40 -42.50 (-0.08%)",
          nearbyLabel: "NIFTY BANK",
        },
        recovered: false,
      },
    });
    expect(result.status).toBe("ok");
    expect(result.value).toBe(55012.4);
  });

  it("marks recovered extractions values", () => {
    const result = extractTrackedField({
      field: stockField,
      raw: "37",
      find: {
        element: { id: "1", text: "37", nearbyLabel: "Stock remaining" },
        recovered: true,
        confidence: 0.9,
        recoverySignals: [
          { id: "1", label: "Same accessible name", matched: true },
        ],
      },
    });
    expect(result.status).toBe("recovered");
    expect(result.recovery?.confidence).toBe(0.9);
  });
});

describe("recovery scoring", () => {
  it("prefers exact selector matches", () => {
    const page = buildSupplierPage("normal");
    const resolved = resolveTarget(
      {
        selectorHint: "js-stock-remaining",
        accessibleName: "Stock remaining",
        nearbyLabel: "Stock remaining",
        expectedType: "number",
      },
      page.elements,
    );
    expect(resolved.element?.text).toBe("37");
    expect(resolved.recovered).toBe(false);
  });

  it("recovers after selector drift", () => {
    const page = buildSupplierPage("selector-drift");
    const resolved = resolveTarget(
      {
        selectorHint: "js-stock-remaining",
        accessibleName: "Stock remaining",
        nearbyLabel: "Stock remaining",
        expectedType: "number",
      },
      page.elements,
    );
    expect(resolved.element?.text).toBe("37");
    expect(resolved.recovered).toBe(true);
    expect(resolved.confidence).toBeGreaterThanOrEqual(0.55);
  });

  it("scores accessible name highly", () => {
    const score = scoreCandidate(
      { accessibleName: "Price", nearbyLabel: "Price", expectedType: "currency" },
      {
        id: "p",
        text: "₹8,499",
        accessibleName: "Price",
        nearbyLabel: "Price",
      },
    );
    expect(score.score).toBeGreaterThan(0.7);
  });

  it("ranks stock above price for stock locator", () => {
    const page = buildSupplierPage("normal");
    const ranked = rankCandidates(
      {
        accessibleName: "Stock remaining",
        nearbyLabel: "Stock remaining",
        expectedType: "number",
      },
      page.elements,
    );
    expect(ranked[0]?.element.nearbyLabel).toBe("Stock remaining");
  });
});

describe("DemoAutomationEngine", () => {
  const engine = new DemoAutomationEngine();
  const supplier = DEMO_FLOWS.find((f) => f.id === "flow_supplier_inventory")!;

  it("runs a healthy supplier lookup", async () => {
    const run = await engine.execute({
      flow: supplier,
      scenario: "normal",
      instant: true,
    });
    expect(run.status).toBe("healthy");
    expect(run.results.some((r) => r.fieldId === "field_stock")).toBe(true);
    const stock = run.results.find((r) => r.fieldId === "field_stock");
    expect(stock?.value).toBe(37);
  });

  it("quarantines sold-out stock", async () => {
    const run = await engine.execute({
      flow: supplier,
      scenario: "sold-out",
      instant: true,
    });
    expect(run.status).toBe("quarantined");
    const stock = run.results.find((r) => r.fieldId === "field_stock");
    expect(stock?.status).toBe("quarantined");
    expect(stock?.violation?.foundRaw).toBe("Sold out");
  });

  it("recovers after selector drift", async () => {
    const run = await engine.execute({
      flow: supplier,
      scenario: "selector-drift",
      instant: true,
    });
    expect(run.status).toBe("recovered");
    const stock = run.results.find((r) => r.fieldId === "field_stock");
    expect(stock?.status).toBe("recovered");
    expect(stock?.value).toBe(37);
  });

  it("fails when the field is missing", async () => {
    const run = await engine.execute({
      flow: supplier,
      scenario: "missing",
      instant: true,
    });
    expect(["failed", "quarantined"]).toContain(run.status);
    const stock = run.results.find((r) => r.fieldId === "field_stock");
    expect(["failed", "quarantined"]).toContain(stock?.status);
  });

  it("recovers invoice balance with stale selector", async () => {
    const invoice = DEMO_FLOWS.find((f) => f.id === "flow_invoice_balance")!;
    const run = await engine.execute({
      flow: invoice,
      scenario: "normal",
      instant: true,
    });
    expect(run.status).toBe("recovered");
    expect(run.results[0]?.status).toBe("recovered");
  });

  it("replays a taught localhost supplier flow successfully", async () => {
    const taught = {
      ...DEMO_FLOWS[0],
      id: "flow_taught_demo",
      domain: "localhost",
      name: "Inventory lookup",
      steps: [
        {
          id: "t1",
          order: 1,
          kind: "navigate" as const,
          summary: "Opened localhost",
          technical: { url: "http://localhost:3000/demo/supplier" },
        },
        {
          id: "t2",
          order: 2,
          kind: "click" as const,
          summary: "Clicked “MX Master 3S”",
          technical: { accessibleName: "MX Master 3S" },
        },
        {
          id: "t3",
          order: 3,
          kind: "click" as const,
          summary: "Clicked “Inventory”",
          technical: { accessibleName: "Inventory" },
        },
        {
          id: "t4",
          order: 4,
          kind: "extract" as const,
          summary: "Extracted “Stock”",
          technical: { accessibleName: "Stock remaining" },
        },
      ],
      trackedFields: [
        {
          ...DEMO_FLOWS[0].trackedFields[0],
          id: "field_taught_1",
          name: "Stock",
        },
      ],
    };

    const run = await engine.execute({
      flow: taught,
      scenario: "normal",
      instant: true,
    });
    expect(run.status).toBe("healthy");
    expect(
      run.steps.every((s) => s.status === "success" || s.status === "recovered"),
    ).toBe(true);
    expect(run.results[0]?.value).toBe(37);
  });
});

describe("run status + flow apply", () => {
  it("derives quarantined over recovered", () => {
    const results: ExtractedResult[] = [
      {
        fieldId: "a",
        fieldName: "A",
        value: 1,
        status: "recovered",
      },
      {
        fieldId: "b",
        fieldName: "B",
        value: null,
        status: "quarantined",
      },
    ];
    expect(deriveRunStatus(results)).toBe("quarantined");
  });

  it("marks run failed when a click step fails even with empty results", () => {
    expect(
      deriveRunStatus(
        [],
        [
          {
            id: "1",
            order: 1,
            kind: "click",
            label: "Clicked Inventory",
            status: "failed",
            detail: "Click target not found",
          },
        ],
      ),
    ).toBe("failed");
  });

  it("updates flow fields from a healthy run", () => {
    const flow = structuredClone(DEMO_FLOWS[0]);
    const run: Run = {
      id: "run_test",
      flowId: flow.id,
      status: "healthy",
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: 100,
      steps: [],
      results: [
        {
          fieldId: "field_stock",
          fieldName: "Stock remaining",
          value: 30,
          previousValue: 37,
          status: "ok",
        },
      ],
      summary: "ok",
    };
    const next = applyRunToFlow(flow, run);
    expect(next.trackedFields[0]?.latestValue).toBe(30);
    expect(next.status).toBe("healthy");
    expect(next.lastRunAt).toBe(run.completedAt);
  });

  it("does not overwrite a value the user already accepted", () => {
    const flow = structuredClone(DEMO_FLOWS[0]);
    flow.trackedFields[0] = {
      ...flow.trackedFields[0]!,
      latestValue: 24282.95,
      status: "healthy",
      changeLabel: "Accepted “24,282.95”",
    };
    const run: Run = {
      id: "run_test",
      flowId: flow.id,
      status: "quarantined",
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: 100,
      steps: [],
      results: [
        {
          fieldId: "field_stock",
          fieldName: "Stock remaining",
          value: null,
          previousValue: 37,
          status: "quarantined",
          violation: {
            fieldId: "field_stock",
            fieldName: "Stock remaining",
            expectedSummary: "Number · 0–500",
            foundRaw: "24,282.95",
            message: "out of range",
          },
        },
      ],
      summary: "withheld",
    };
    const next = applyRunToFlow(flow, run);
    expect(next.trackedFields[0]?.latestValue).toBe(24282.95);
    expect(next.trackedFields[0]?.changeLabel).toBe("Accepted “24,282.95”");
  });
});
