import pg from "pg";
import { config } from "./config.js";

function useSsl(databaseUrl: string): boolean {
  const url = databaseUrl.toLowerCase();
  if (url.includes("sslmode=disable") || url.includes("ssl=false")) return false;
  if (url.includes("sslmode=require") || url.includes("ssl=true")) return true;
  // Local Docker / loopback Postgres has no SSL.
  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname;
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "db" ||
      host.endsWith(".local")
    ) {
      return false;
    }
  } catch {
    // fall through
  }
  return true;
}

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: useSsl(config.databaseUrl) ? { rejectUnauthorized: false } : false,
});
