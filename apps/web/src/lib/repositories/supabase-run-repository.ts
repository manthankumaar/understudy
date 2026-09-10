import type { RunRepository } from "@understudy/domain";
import { createClient } from "@/lib/supabase/client";
import { rowToRun, runToRow, type RunRow } from "@/lib/repositories/mappers";

async function requireUserId(): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

export const supabaseRunRepository: RunRepository = {
  async listByFlow(flowId) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("runs")
      .select("*")
      .eq("flow_id", flowId)
      .order("started_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as RunRow[]).map(rowToRun);
  },

  async getById(runId) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("runs")
      .select("*")
      .eq("id", runId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToRun(data as RunRow) : null;
  },

  async save(run) {
    const userId = await requireUserId();
    const supabase = createClient();
    const row = runToRow(run, userId);
    const { data, error } = await supabase
      .from("runs")
      .upsert(
        {
          ...row,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,id" },
      )
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return rowToRun(data as RunRow);
  },

  async listRecent(limit = 20) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as RunRow[]).map(rowToRun);
  },
};
