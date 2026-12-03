import { Router } from "express";
import {
  nextRunAfterResume,
  statusAfterResume,
  type Flow,
} from "@understudy/domain";
import { pool } from "../db.js";
import { rowToFlow, type FlowRow } from "../lib/mappers.js";
import { requireAuth } from "../middleware/auth.js";

export const flowsRouter = Router();

flowsRouter.use(requireAuth);

flowsRouter.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query<FlowRow>(
      `select * from flows where user_id = $1 order by created_at asc`,
      [req.user!.id],
    );
    res.json({ flows: rows.map(rowToFlow) });
  } catch (error) {
    next(error);
  }
});

flowsRouter.get("/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query<FlowRow>(
      `select * from flows where user_id = $1 and id = $2`,
      [req.user!.id, req.params.id],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Flow not found" });
      return;
    }
    res.json({ flow: rowToFlow(rows[0]) });
  } catch (error) {
    next(error);
  }
});

flowsRouter.post("/", async (req, res, next) => {
  try {
    const flow = req.body as Partial<Flow>;
    if (
      !flow ||
      typeof flow.id !== "string" ||
      typeof flow.name !== "string" ||
      typeof flow.domain !== "string" ||
      !Array.isArray(flow.steps) ||
      !Array.isArray(flow.trackedFields)
    ) {
      res.status(400).json({ error: "Invalid flow payload" });
      return;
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

    const { rows } = await pool.query<FlowRow>(
      `insert into flows (
         id, user_id, name, domain, status, schedule, tracked_fields, steps,
         created_at, last_run_at, next_run_at, success_rate, last_change_summary,
         is_demo_seed, updated_at
       ) values (
         $1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,
         $9,$10,$11,$12,$13,false, now()
       )
       on conflict (user_id, id) do update set
         name = excluded.name,
         domain = excluded.domain,
         status = excluded.status,
         schedule = excluded.schedule,
         tracked_fields = excluded.tracked_fields,
         steps = excluded.steps,
         last_run_at = excluded.last_run_at,
         next_run_at = excluded.next_run_at,
         success_rate = excluded.success_rate,
         last_change_summary = excluded.last_change_summary,
         updated_at = now()
       returning *`,
      [
        complete.id,
        req.user!.id,
        complete.name,
        complete.domain,
        complete.status,
        JSON.stringify(complete.schedule),
        JSON.stringify(complete.trackedFields),
        JSON.stringify(complete.steps),
        complete.createdAt,
        complete.lastRunAt,
        complete.nextRunAt,
        complete.successRate,
        complete.lastChangeSummary ?? null,
      ],
    );

    res.status(201).json({ flow: rowToFlow(rows[0]!) });
  } catch (error) {
    next(error);
  }
});

flowsRouter.patch("/:id", async (req, res, next) => {
  try {
    const flow = req.body as Flow;
    if (!flow || flow.id !== req.params.id) {
      res.status(400).json({ error: "Invalid flow payload" });
      return;
    }
    const { rows } = await pool.query<FlowRow>(
      `update flows set
         name = $3,
         domain = $4,
         status = $5,
         schedule = $6::jsonb,
         tracked_fields = $7::jsonb,
         steps = $8::jsonb,
         last_run_at = $9,
         next_run_at = $10,
         success_rate = $11,
         last_change_summary = $12,
         updated_at = now()
       where user_id = $1 and id = $2
       returning *`,
      [
        req.user!.id,
        flow.id,
        flow.name,
        flow.domain,
        flow.status,
        JSON.stringify(flow.schedule),
        JSON.stringify(flow.trackedFields),
        JSON.stringify(flow.steps),
        flow.lastRunAt,
        flow.nextRunAt,
        flow.successRate,
        flow.lastChangeSummary ?? null,
      ],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Flow not found" });
      return;
    }
    res.json({ flow: rowToFlow(rows[0]) });
  } catch (error) {
    next(error);
  }
});

flowsRouter.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      `delete from flows where user_id = $1 and id = $2`,
      [req.user!.id, req.params.id],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Flow not found" });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

flowsRouter.post("/:id/pause", async (req, res, next) => {
  try {
    const { rows } = await pool.query<FlowRow>(
      `update flows set status = 'paused', next_run_at = null, updated_at = now()
       where user_id = $1 and id = $2
       returning *`,
      [req.user!.id, req.params.id],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Flow not found" });
      return;
    }
    res.json({ flow: rowToFlow(rows[0]) });
  } catch (error) {
    next(error);
  }
});

flowsRouter.post("/:id/resume", async (req, res, next) => {
  try {
    const existing = await pool.query<FlowRow>(
      `select * from flows where user_id = $1 and id = $2`,
      [req.user!.id, req.params.id],
    );
    if (!existing.rows[0]) {
      res.status(404).json({ error: "Flow not found" });
      return;
    }

    const flow = rowToFlow(existing.rows[0]);
    if (flow.status !== "paused") {
      res.json({ flow });
      return;
    }

    const status = statusAfterResume(flow);
    const next = nextRunAfterResume(flow.schedule);
    const { rows } = await pool.query<FlowRow>(
      `update flows
         set status = $3,
             next_run_at = $4,
             updated_at = now()
       where user_id = $1 and id = $2
       returning *`,
      [req.user!.id, req.params.id, status, next ? next.toISOString() : null],
    );
    res.json({ flow: rowToFlow(rows[0]!) });
  } catch (error) {
    next(error);
  }
});
