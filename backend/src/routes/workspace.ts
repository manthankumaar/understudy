import { Router } from "express";
import { DEMO_FLOWS, DEMO_RUNS } from "@understudy/domain";
import { pool } from "../db.js";
import { isDemoWorkspaceEmail } from "../lib/demo-workspace.js";
import { requireAuth } from "../middleware/auth.js";
import type { ProfileRow } from "../lib/mappers.js";

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.post("/seed", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const profileResult = await pool.query<ProfileRow>(
      `select id, email, full_name, avatar_url, onboarded, workspace_seeded,
              password_hash, created_at
       from profiles where id = $1`,
      [userId],
    );
    const profile = profileResult.rows[0];
    if (!profile) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }

    if (!isDemoWorkspaceEmail(profile.email)) {
      await pool.query(
        `delete from flows where user_id = $1 and is_demo_seed = true`,
        [userId],
      );
      await pool.query(
        `update profiles set workspace_seeded = true, updated_at = now() where id = $1`,
        [userId],
      );
      res.json({ seeded: false, reason: "demo_not_allowed" });
      return;
    }

    if (profile.workspace_seeded) {
      res.json({ seeded: false, reason: "already_seeded" });
      return;
    }

    const existing = await pool.query(
      `select id from flows where user_id = $1 limit 1`,
      [userId],
    );
    if (existing.rows.length > 0) {
      await pool.query(
        `update profiles set workspace_seeded = true, updated_at = now() where id = $1`,
        [userId],
      );
      res.json({ seeded: false, reason: "flows_exist" });
      return;
    }

    const client = await pool.connect();
    try {
      await client.query("begin");
      for (const flow of DEMO_FLOWS) {
        await client.query(
          `insert into flows (
             id, user_id, name, domain, status, schedule, tracked_fields, steps,
             created_at, last_run_at, next_run_at, success_rate, last_change_summary,
             is_demo_seed, updated_at
           ) values (
             $1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,
             $9,$10,$11,$12,$13,true, now()
           )
           on conflict (user_id, id) do nothing`,
          [
            flow.id,
            userId,
            flow.name,
            flow.domain,
            flow.status,
            JSON.stringify(flow.schedule),
            JSON.stringify(flow.trackedFields),
            JSON.stringify(flow.steps),
            flow.createdAt,
            flow.lastRunAt,
            flow.nextRunAt,
            flow.successRate,
            flow.lastChangeSummary ?? null,
          ],
        );
      }

      for (const run of DEMO_RUNS.filter((r) =>
        DEMO_FLOWS.some((f) => f.id === r.flowId),
      )) {
        await client.query(
          `insert into runs (
             id, user_id, flow_id, status, started_at, completed_at, duration_ms,
             summary, steps, results, updated_at
           ) values (
             $1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb, now()
           )
           on conflict (user_id, id) do nothing`,
          [
            run.id,
            userId,
            run.flowId,
            run.status,
            run.startedAt,
            run.completedAt,
            run.durationMs,
            run.summary ?? null,
            JSON.stringify(run.steps),
            JSON.stringify(run.results),
          ],
        );
      }

      await client.query(
        `update profiles set workspace_seeded = true, updated_at = now() where id = $1`,
        [userId],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }

    res.json({ seeded: true });
  } catch (error) {
    next(error);
  }
});
