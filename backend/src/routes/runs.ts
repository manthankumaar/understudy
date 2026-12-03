import { Router } from "express";
import type { Run } from "@understudy/domain";
import { pool } from "../db.js";
import { rowToRun, type RunRow } from "../lib/mappers.js";
import { requireAuth } from "../middleware/auth.js";

export const runsRouter = Router();

runsRouter.use(requireAuth);

runsRouter.get("/by-flow/:flowId", async (req, res, next) => {
  try {
    const { rows } = await pool.query<RunRow>(
      `select * from runs
       where user_id = $1 and flow_id = $2
       order by started_at desc`,
      [req.user!.id, req.params.flowId],
    );
    res.json({ runs: rows.map(rowToRun) });
  } catch (error) {
    next(error);
  }
});

runsRouter.get("/recent", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit ?? 20), 100);
    const { rows } = await pool.query<RunRow>(
      `select * from runs where user_id = $1 order by started_at desc limit $2`,
      [req.user!.id, limit],
    );
    res.json({ runs: rows.map(rowToRun) });
  } catch (error) {
    next(error);
  }
});

runsRouter.get("/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query<RunRow>(
      `select * from runs where user_id = $1 and id = $2`,
      [req.user!.id, req.params.id],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Run not found" });
      return;
    }
    res.json({ run: rowToRun(rows[0]) });
  } catch (error) {
    next(error);
  }
});

runsRouter.post("/", async (req, res, next) => {
  try {
    const run = req.body as Run;
    if (!run?.id || !run.flowId) {
      res.status(400).json({ error: "Invalid run payload" });
      return;
    }

    const { rows } = await pool.query<RunRow>(
      `insert into runs (
         id, user_id, flow_id, status, started_at, completed_at, duration_ms,
         summary, steps, results, updated_at
       ) values (
         $1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb, now()
       )
       on conflict (user_id, id) do update set
         status = excluded.status,
         started_at = excluded.started_at,
         completed_at = excluded.completed_at,
         duration_ms = excluded.duration_ms,
         summary = excluded.summary,
         steps = excluded.steps,
         results = excluded.results,
         updated_at = now()
       returning *`,
      [
        run.id,
        req.user!.id,
        run.flowId,
        run.status,
        run.startedAt,
        run.completedAt,
        run.durationMs,
        run.summary ?? null,
        JSON.stringify(run.steps ?? []),
        JSON.stringify(run.results ?? []),
      ],
    );

    res.status(201).json({ run: rowToRun(rows[0]!) });
  } catch (error) {
    next(error);
  }
});
