import { apiFetch } from "@/lib/api/client";

export async function ensureWorkspaceSeeded(): Promise<void> {
  await apiFetch("/workspace/seed", { method: "POST", body: "{}" });
}
