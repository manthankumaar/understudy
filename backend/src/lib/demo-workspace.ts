import { config } from "../config.js";
import { pool } from "../db.js";

export function isDemoWorkspaceEmail(email: string | null | undefined): boolean {
  const allowed = config.demoWorkspaceEmail;
  if (!allowed) return false;
  return (email ?? "").trim().toLowerCase() === allowed;
}

/** Drop fixture checks from every account except the demo workspace mailbox. */
export async function removeDemoSeedsFromOtherWorkspaces(): Promise<number> {
  const result = await pool.query(
    `delete from flows
     where is_demo_seed = true
       and user_id in (
         select id from profiles
         where lower(coalesce(email, '')) is distinct from $1
       )`,
    [config.demoWorkspaceEmail || null],
  );
  return result.rowCount ?? 0;
}
