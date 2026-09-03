import type {
  FlowRepository,
  RecoveryProposal,
  TargetRecoveryService,
} from "@understudy/domain";
import { rankCandidates, toRecoveryProposal } from "../recovery";
import type { ReplayScenario } from "../types";
import { buildGenericPage, buildSupplierPage } from "./scenarios";

export class DemoTargetRecoveryService implements TargetRecoveryService {
  constructor(
    private readonly flows: FlowRepository,
    private readonly scenario: ReplayScenario = "selector-drift",
  ) {}

  async proposeTarget(input: {
    flowId: string;
    fieldId: string;
    scenario?: string;
  }): Promise<RecoveryProposal | null> {
    const flow = await this.flows.getById(input.flowId);
    if (!flow) return null;
    const field = flow.trackedFields.find((f) => f.id === input.fieldId);
    if (!field) return null;

    const scenario = (input.scenario as ReplayScenario | undefined) ?? this.scenario;
    const page =
      flow.id === "flow_supplier_inventory" || flow.domain.includes("supplier")
        ? buildSupplierPage(scenario)
        : buildGenericPage(flow.domain);

    const ranked = rankCandidates(
      {
        accessibleName: field.name,
        nearbyLabel: field.name,
        expectedType: field.type,
        // Intentionally stale selector so recovery is required
        selectorHint: "legacy-missing-hook",
      },
      page.elements,
    )[0];

    return toRecoveryProposal(field.id, ranked);
  }
}
