# @understudy/automation-core

Automation engine interfaces and the **DemoAutomationEngine** adapter.

## Design

```
UI / AutomationService
        │
 AutomationEngine.execute(flow, scenario?)
        │
 BrowserDriver (navigate / click / find / extract)
        │
 DemoBrowserDriver  →  later: ChromeExtensionDriver
```

Principles:
- Prefer quarantine over silent wrong values (`extractTrackedField` + domain contracts)
- Recover via multi-signal matching when selectors drift
- Keep browser I/O behind `BrowserDriver` so the extension can plug in later

## Demo scenarios

Aligned with `/demo/supplier?scenario=…`:

`normal`, `selector-drift`, `dom-reorder`, `overlay`, `sold-out`, `wrong-type`, `missing`, `extreme-value`, `duplicate-label`, `locale-change`

## Usage

```ts
import {
  DemoAutomationEngine,
  createAutomationService,
} from "@understudy/automation-core";

const engine = new DemoAutomationEngine();
const run = await engine.execute({
  flow,
  scenario: "sold-out",
  instant: true,
});

const automation = createAutomationService({
  flows: mockFlowRepository,
  runs: mockRunRepository,
  instant: true,
});
await automation.runNow("flow_supplier_inventory");
```

## Scripts

```bash
npm run test -w @understudy/automation-core
npm run typecheck -w @understudy/automation-core
```
