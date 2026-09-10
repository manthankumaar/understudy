import { computeDashboardSummary } from "@understudy/domain";
import { supabaseFlowRepository } from "@/lib/repositories/supabase-flow-repository";
import { ensureWorkspaceSeeded } from "@/lib/services/workspace-seed";

export async function getDashboardData() {
  await ensureWorkspaceSeeded();
  const flows = await supabaseFlowRepository.list();
  return {
    flows,
    summary: computeDashboardSummary(flows),
  };
}
