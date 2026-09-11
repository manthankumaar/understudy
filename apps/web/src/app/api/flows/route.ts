import { NextResponse } from "next/server";
import type { Flow } from "@understudy/domain";
import { createClient } from "@/lib/supabase/server";
import { flowToRow } from "@/lib/repositories/mappers";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const flow = body as Partial<Flow>;
  if (
    !flow ||
    typeof flow.id !== "string" ||
    typeof flow.name !== "string" ||
    typeof flow.domain !== "string" ||
    !Array.isArray(flow.steps) ||
    !Array.isArray(flow.trackedFields)
  ) {
    return NextResponse.json({ error: "Invalid flow payload" }, { status: 400 });
  }

  const complete: Flow = {
    id: flow.id,
    name: flow.name,
    domain: flow.domain,
    status: flow.status ?? "healthy",
    schedule: flow.schedule ?? {
      cadence: "manual",
      timezone: "UTC",
      onlyWhileChromeOpen: true,
    },
    trackedFields: flow.trackedFields,
    steps: flow.steps,
    createdAt: flow.createdAt ?? new Date().toISOString(),
    lastRunAt: flow.lastRunAt ?? null,
    nextRunAt: flow.nextRunAt ?? null,
    successRate: flow.successRate ?? 1,
    lastChangeSummary: flow.lastChangeSummary,
  };

  const row = {
    ...flowToRow(complete, user.id),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("flows")
    .upsert(row, { onConflict: "user_id,id" })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id });
}
