import type { Flow, FlowRepository } from "@understudy/domain";
import { createClient } from "@/lib/supabase/client";
import { flowToRow, rowToFlow, type FlowRow } from "@/lib/repositories/mappers";

async function requireUserId(): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not authenticated");
  return user.id;
}

export const supabaseFlowRepository: FlowRepository = {
  async list() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("flows")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data as FlowRow[]).map(rowToFlow);
  },

  async getById(id) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("flows")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? rowToFlow(data as FlowRow) : null;
  },

  async save(flow) {
    const userId = await requireUserId();
    const supabase = createClient();
    const row = flowToRow(flow, userId);
    const { data, error } = await supabase
      .from("flows")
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
    return rowToFlow(data as FlowRow);
  },

  async delete(id) {
    const supabase = createClient();
    const { error } = await supabase.from("flows").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async pause(id) {
    const flow = await this.getById(id);
    if (!flow) throw new Error("Flow not found");
    const next: Flow = { ...flow, status: "paused", nextRunAt: null };
    return this.save(next);
  },
};
