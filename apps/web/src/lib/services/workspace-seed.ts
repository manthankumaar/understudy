import { DEMO_FLOWS, DEMO_RUNS } from "@understudy/domain";
import { createClient } from "@/lib/supabase/client";
import { flowToRow, runToRow } from "@/lib/repositories/mappers";
import { supabaseFlowRepository } from "@/lib/repositories/supabase-flow-repository";

/**
 * Seeds Supplier Inventory (+ other fixtures) once per user.
 * Uses profiles.workspace_seeded so discarding all flows does not re-seed forever.
 */
export async function ensureWorkspaceSeeded(): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("workspace_seeded")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) throw new Error(profileError.message);
  if (profile?.workspace_seeded) return;

  const existing = await supabaseFlowRepository.list();
  if (existing.length > 0) {
    await markSeeded(user.id, user.email);
    return;
  }

  const flowRows = DEMO_FLOWS.map((flow) => ({
    ...flowToRow(flow, user.id, { isDemoSeed: true }),
    updated_at: new Date().toISOString(),
  }));
  const { error: flowInsertError } = await supabase.from("flows").insert(flowRows);
  if (flowInsertError) throw new Error(flowInsertError.message);

  const runRows = DEMO_RUNS.filter((run) =>
    DEMO_FLOWS.some((flow) => flow.id === run.flowId),
  ).map((run) => ({
    ...runToRow(run, user.id),
    updated_at: new Date().toISOString(),
  }));
  if (runRows.length > 0) {
    const { error: runInsertError } = await supabase.from("runs").insert(runRows);
    if (runInsertError) throw new Error(runInsertError.message);
  }

  await markSeeded(user.id, user.email);
}

async function markSeeded(userId: string, email: string | undefined) {
  const supabase = createClient();
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      email: email ?? null,
      workspace_seeded: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(error.message);
}
