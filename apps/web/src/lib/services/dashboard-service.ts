import { computeDashboardSummary } from "@understudy/domain";
import { httpFlowRepository } from "@/lib/repositories/http-flow-repository";
import { ensureWorkspaceSeeded } from "@/lib/services/workspace-seed";

export async function getDashboardData() {
  await ensureWorkspaceSeeded();
  const flows = await httpFlowRepository.list();
  return {
    flows,
    summary: computeDashboardSummary(flows),
  };
}
