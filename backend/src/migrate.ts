import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";
import { removeDemoSeedsFromOtherWorkspaces } from "./lib/demo-workspace.js";

/** Apply init.sql (IF NOT EXISTS) so existing volumes still pick up schema. */
export async function migrate(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const sqlPath = resolve(here, "../sql/init.sql");
  const sql = readFileSync(sqlPath, "utf8");
  await pool.query(sql);
  console.log("[api] schema ensured");
  const removed = await removeDemoSeedsFromOtherWorkspaces();
  if (removed > 0) {
    console.log(
      `[api] removed ${removed} demo-seeded check${removed === 1 ? "" : "s"} from other workspaces`,
    );
  }
}

const isCli = process.argv[1]?.includes("migrate");
if (isCli) {
  migrate()
    .then(() => pool.end())
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
