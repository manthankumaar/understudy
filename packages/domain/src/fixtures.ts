import type { Flow, Run, UserProfile } from "./types";

const now = Date.now();
const minutes = (m: number) => new Date(now - m * 60_000).toISOString();
const hours = (h: number) => new Date(now - h * 3_600_000).toISOString();
const days = (d: number) => new Date(now - d * 86_400_000).toISOString();
const futureHours = (h: number) => new Date(now + h * 3_600_000).toISOString();

export const DEMO_USER: UserProfile = {
  id: "user_demo",
  email: "demo@understudy.dev",
  name: "Alex",
  isDemo: true,
  onboarded: true,
  createdAt: days(12),
};

export const DEMO_FLOWS: Flow[] = [
  {
    id: "flow_supplier_inventory",
    name: "Supplier Inventory",
    domain: "supplier-demo.local",
    status: "healthy",
    schedule: {
      cadence: "daily",
      timeLocal: "09:00",
      timezone: "Asia/Kolkata",
      onlyWhileChromeOpen: true,
    },
    trackedFields: [
      {
        id: "field_stock",
        name: "Stock remaining",
        type: "number",
        latestValue: 37,
        previousValue: 41,
        freshness: "fresh",
        updatedAt: minutes(2),
        expectedCadence: "daily",
        status: "healthy",
        changeLabel: "↓ 4 since yesterday",
        contract: {
          type: "number",
          nullable: false,
          min: 0,
          max: 500,
          mappings: {},
        },
      },
      {
        id: "field_price",
        name: "Price",
        type: "currency",
        latestValue: 8499,
        previousValue: 8499,
        freshness: "fresh",
        updatedAt: minutes(2),
        expectedCadence: "daily",
        status: "healthy",
        contract: {
          type: "currency",
          nullable: false,
          min: 0,
          max: 100000,
          currencyCode: "INR",
          mappings: {},
        },
      },
    ],
    steps: [
      {
        id: "s1",
        order: 1,
        kind: "navigate",
        summary: "Opened Products",
      },
      {
        id: "s2",
        order: 2,
        kind: "click",
        summary: "Clicked “MX Master 3S”",
      },
      {
        id: "s3",
        order: 3,
        kind: "click",
        summary: "Clicked “Inventory”",
      },
      {
        id: "s4",
        order: 4,
        kind: "extract",
        summary: "Extracted “Stock remaining”",
      },
      {
        id: "s5",
        order: 5,
        kind: "extract",
        summary: "Extracted “Price”",
      },
    ],
    createdAt: days(10),
    lastRunAt: minutes(2),
    nextRunAt: futureHours(18),
    successRate: 0.97,
    lastChangeSummary: "Stock remaining ↓ 4",
  },
  {
    id: "flow_invoice_balance",
    name: "Vendor invoice balance",
    domain: "billing.acme-vendors.test",
    status: "recovered",
    schedule: {
      cadence: "daily",
      timeLocal: "08:30",
      timezone: "Asia/Kolkata",
      onlyWhileChromeOpen: true,
    },
    trackedFields: [
      {
        id: "field_balance",
        name: "Outstanding balance",
        type: "currency",
        latestValue: 12450,
        previousValue: 12450,
        freshness: "fresh",
        updatedAt: hours(1),
        expectedCadence: "daily",
        status: "recovered",
        contract: {
          type: "currency",
          nullable: false,
          min: 0,
          mappings: {},
        },
      },
    ],
    steps: [
      { id: "b1", order: 1, kind: "navigate", summary: "Opened Invoices" },
      { id: "b2", order: 2, kind: "click", summary: "Clicked “Open balance”" },
      { id: "b3", order: 3, kind: "extract", summary: "Extracted “Outstanding balance”" },
    ],
    createdAt: days(8),
    lastRunAt: hours(1),
    nextRunAt: futureHours(19),
    successRate: 0.91,
    lastChangeSummary: "Recovered label match",
  },
  {
    id: "flow_app_status",
    name: "Application status",
    domain: "portal.partners.example",
    status: "quarantined",
    schedule: {
      cadence: "hourly",
      timezone: "Asia/Kolkata",
      onlyWhileChromeOpen: true,
    },
    trackedFields: [
      {
        id: "field_status_text",
        name: "Review status",
        type: "text",
        latestValue: null,
        previousValue: "In review",
        freshness: "fresh",
        updatedAt: minutes(40),
        expectedCadence: "hourly",
        status: "quarantined",
        changeLabel: "Result withheld",
        contract: {
          type: "text",
          nullable: false,
          mappings: {},
        },
      },
    ],
    steps: [
      { id: "a1", order: 1, kind: "navigate", summary: "Opened Applications" },
      { id: "a2", order: 2, kind: "click", summary: "Clicked latest submission" },
      { id: "a3", order: 3, kind: "extract", summary: "Extracted “Review status”" },
    ],
    createdAt: days(5),
    lastRunAt: minutes(40),
    nextRunAt: futureHours(0.3),
    successRate: 0.84,
    lastChangeSummary: "Unexpected value quarantined",
  },
  {
    id: "flow_warehouse_eta",
    name: "Warehouse delivery ETA",
    domain: "supplier-demo.local",
    status: "stale",
    schedule: {
      cadence: "daily",
      timeLocal: "10:00",
      timezone: "Asia/Kolkata",
      onlyWhileChromeOpen: true,
    },
    trackedFields: [
      {
        id: "field_eta",
        name: "Delivery estimate",
        type: "text",
        latestValue: "3–5 business days",
        previousValue: "3–5 business days",
        freshness: "stale",
        updatedAt: days(4),
        expectedCadence: "daily",
        status: "stale",
        contract: {
          type: "text",
          nullable: false,
          mappings: {},
        },
      },
    ],
    steps: [
      { id: "w1", order: 1, kind: "navigate", summary: "Opened Inventory" },
      { id: "w2", order: 2, kind: "extract", summary: "Extracted “Delivery estimate”" },
    ],
    createdAt: days(14),
    lastRunAt: days(4),
    nextRunAt: null,
    successRate: 0.88,
    lastChangeSummary: "No successful run in 4 days",
  },
  {
    id: "flow_paused_sku",
    name: "SKU availability (paused)",
    domain: "catalog.northwind.test",
    status: "paused",
    schedule: {
      cadence: "manual",
      timezone: "Asia/Kolkata",
      onlyWhileChromeOpen: true,
    },
    trackedFields: [
      {
        id: "field_avail",
        name: "Available units",
        type: "number",
        latestValue: 12,
        previousValue: 12,
        freshness: "aging",
        updatedAt: days(2),
        expectedCadence: "manual",
        status: "paused",
        contract: {
          type: "number",
          nullable: false,
          min: 0,
          max: 10000,
          mappings: {},
        },
      },
    ],
    steps: [
      { id: "p1", order: 1, kind: "navigate", summary: "Opened Catalog" },
      { id: "p2", order: 2, kind: "extract", summary: "Extracted “Available units”" },
    ],
    createdAt: days(20),
    lastRunAt: days(2),
    nextRunAt: null,
    successRate: 1,
  },
];

export const DEMO_RUNS: Run[] = [
  {
    id: "run_supplier_latest",
    flowId: "flow_supplier_inventory",
    status: "healthy",
    startedAt: minutes(2),
    completedAt: minutes(1.8),
    durationMs: 8200,
    summary: "Extraction contracts passed",
    steps: [
      {
        id: "rs1",
        order: 1,
        kind: "navigate",
        label: "Opened supplier-demo.local",
        status: "success",
        startedAt: minutes(2),
        completedAt: minutes(1.95),
      },
      {
        id: "rs2",
        order: 2,
        kind: "click",
        label: "Found “Products”",
        status: "success",
      },
      {
        id: "rs3",
        order: 3,
        kind: "click",
        label: "Clicked “MX Master 3S”",
        status: "success",
      },
      {
        id: "rs4",
        order: 4,
        kind: "extract",
        label: "Extracted Stock remaining",
        status: "success",
        detail: "Extraction contract passed",
      },
    ],
    results: [
      {
        fieldId: "field_stock",
        fieldName: "Stock remaining",
        value: 37,
        previousValue: 41,
        status: "ok",
      },
      {
        fieldId: "field_price",
        fieldName: "Price",
        value: 8499,
        previousValue: 8499,
        status: "ok",
      },
    ],
  },
  {
    id: "run_invoice_recovered",
    flowId: "flow_invoice_balance",
    status: "recovered",
    startedAt: hours(1),
    completedAt: hours(0.98),
    durationMs: 11400,
    summary: "Recovered automatically",
    steps: [
      {
        id: "ri1",
        order: 1,
        kind: "navigate",
        label: "Opened billing.acme-vendors.test",
        status: "success",
      },
      {
        id: "ri2",
        order: 2,
        kind: "extract",
        label: "Extracted Outstanding balance",
        status: "recovered",
        detail: "The page changed since the original recording.",
        recovery: {
          summary: "Recovered automatically",
          originalMatch: "class-based selector no longer available",
          confidence: 0.94,
          recoveredUsing: [
            { id: "1", label: "Same accessible name", matched: true },
            { id: "2", label: "Same nearby label", matched: true },
            { id: "3", label: "Same value type", matched: true },
            { id: "4", label: "Similar DOM context", matched: true },
          ],
        },
      },
    ],
    results: [
      {
        fieldId: "field_balance",
        fieldName: "Outstanding balance",
        value: 12450,
        previousValue: 12450,
        status: "recovered",
        recovery: {
          summary: "Recovered automatically",
          originalMatch: "class-based selector no longer available",
          confidence: 0.94,
          recoveredUsing: [
            { id: "1", label: "Same accessible name", matched: true },
            { id: "2", label: "Same nearby label", matched: true },
            { id: "3", label: "Same value type", matched: true },
            { id: "4", label: "Similar DOM context", matched: true },
          ],
        },
      },
    ],
  },
  {
    id: "run_supplier_yesterday",
    flowId: "flow_supplier_inventory",
    status: "healthy",
    startedAt: days(1),
    completedAt: days(0.999),
    durationMs: 7600,
    summary: "Extraction contracts passed",
    steps: [
      {
        id: "sy1",
        order: 1,
        kind: "navigate",
        label: "Opened supplier-demo.local",
        status: "success",
      },
      {
        id: "sy2",
        order: 2,
        kind: "extract",
        label: "Extracted Stock remaining",
        status: "success",
      },
    ],
    results: [
      {
        fieldId: "field_stock",
        fieldName: "Stock remaining",
        value: 41,
        previousValue: 44,
        status: "ok",
      },
      {
        fieldId: "field_price",
        fieldName: "Price",
        value: 8499,
        previousValue: 8499,
        status: "ok",
      },
    ],
  },
  {
    id: "run_app_quarantined",
    flowId: "flow_app_status",
    status: "quarantined",
    startedAt: minutes(40),
    completedAt: minutes(39.8),
    durationMs: 9100,
    summary: "Result withheld",
    steps: [
      {
        id: "aq1",
        order: 1,
        kind: "navigate",
        label: "Opened portal.partners.example",
        status: "success",
      },
      {
        id: "aq2",
        order: 2,
        kind: "click",
        label: "Clicked latest submission",
        status: "success",
      },
      {
        id: "aq3",
        order: 3,
        kind: "extract",
        label: "Extracted Review status",
        status: "failed",
        detail: "Value violated extraction contract",
      },
    ],
    results: [
      {
        fieldId: "field_status_text",
        fieldName: "Review status",
        value: null,
        previousValue: "In review",
        status: "quarantined",
        violation: {
          fieldId: "field_status_text",
          fieldName: "Review status",
          expectedSummary: "Text · not empty",
          foundRaw: "—",
          nearbyLabel: "Review status",
          message: "I found something unexpected and didn’t want to guess.",
        },
      },
    ],
  },
  {
    id: "run_sold_out_quarantine",
    flowId: "flow_supplier_inventory",
    status: "quarantined",
    startedAt: days(3),
    completedAt: days(2.999),
    durationMs: 8800,
    summary: "Result withheld — contract violation",
    steps: [
      {
        id: "so1",
        order: 1,
        kind: "navigate",
        label: "Opened supplier-demo.local",
        status: "success",
        startedAt: days(3),
      },
      {
        id: "so2",
        order: 2,
        kind: "click",
        label: "Clicked “MX Master 3S”",
        status: "success",
      },
      {
        id: "so3",
        order: 3,
        kind: "extract",
        label: "Extracted Stock remaining",
        status: "failed",
        detail: "Expected number, found text",
      },
    ],
    results: [
      {
        fieldId: "field_stock",
        fieldName: "Stock remaining",
        value: null,
        previousValue: 44,
        status: "quarantined",
        violation: {
          fieldId: "field_stock",
          fieldName: "Stock remaining",
          expectedSummary: "Number · 0–500",
          foundRaw: "Sold out",
          nearbyLabel: "Stock remaining",
          message: "I found something unexpected and didn’t want to guess.",
        },
      },
    ],
  },
];

export function computeDashboardSummary(flows: Flow[]) {
  return {
    healthyFlows: flows.filter((f) => f.status === "healthy" || f.status === "recovered")
      .length,
    needsAttention: flows.filter(
      (f) =>
        f.status === "needs_attention" ||
        f.status === "quarantined" ||
        f.status === "stale",
    ).length,
    changesDetected: flows.filter((f) => Boolean(f.lastChangeSummary?.includes("↓") || f.lastChangeSummary?.includes("↑")))
      .length,
    runsToday: flows.filter((f) => {
      if (!f.lastRunAt) return false;
      const d = new Date(f.lastRunAt);
      const t = new Date();
      return d.toDateString() === t.toDateString();
    }).length,
  };
}
