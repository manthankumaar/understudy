import { computeDashboardSummary } from "@understudy/domain";
import { mockFlowRepository } from "@/lib/repositories/mock-flow-repository";

export async function getDashboardData() {
  const flows = await mockFlowRepository.list();
  return {
    flows,
    summary: computeDashboardSummary(flows),
  };
}
