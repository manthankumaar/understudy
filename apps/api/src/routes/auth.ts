import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { config } from "../config.js";
import { pool } from "../db.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { rowToProfile, type ProfileRow } from "../lib/mappers.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  name: z.string().min(1).optional(),
});

authRouter.post("/sign-up", async (req, res, next) => {
  try {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid sign-up payload" });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const name =
      parsed.data.name?.trim() ||
      email.split("@")[0] ||
      "User";
    const passwordHash = await hashPassword(parsed.data.password);
    const id = randomUUID();

    const existing = await pool.query(`select id from profiles where email = $1`, [
      email,
    ]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: "An account with that email already exists." });
      return;
    }

    const { rows } = await pool.query<ProfileRow>(
      `insert into profiles (id, email, full_name, password_hash, onboarded, workspace_seeded)
       values ($1, $2, $3, $4, false, false)
       returning id, email, full_name, avatar_url, onboarded, workspace_seeded, password_hash, created_at`,
      [id, email, name, passwordHash],
    );

    req.session.userId = rows[0]!.id;
    res.status(201).json({ user: rowToProfile(rows[0]!) });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/sign-in", async (req, res, next) => {
  try {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid sign-in payload" });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const { rows } = await pool.query<ProfileRow>(
      `select id, email, full_name, avatar_url, onboarded, workspace_seeded,
              password_hash, created_at
       from profiles where email = $1`,
      [email],
    );
    const row = rows[0];
    if (!row?.password_hash) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    const ok = await verifyPassword(parsed.data.password, row.password_hash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    req.session.userId = row.id;
    res.json({ user: rowToProfile(row) });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/sign-out", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
      next(err);
      return;
    }
    res.clearCookie(config.cookieName);
    res.json({ ok: true });
  });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post("/forgot-password", (_req, res) => {
  res.status(501).json({
    error: "Password reset email is not configured yet. Contact support or create a new account.",
  });
});

authRouter.post("/reset-password", (_req, res) => {
  res.status(501).json({ error: "Password reset is not available yet." });
});
