import type { NextFunction, Request, Response } from "express";
import { pool } from "../db.js";
import { rowToProfile, type ProfileRow } from "../lib/mappers.js";

export async function loadSessionUser(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.session.userId;
    if (!userId) {
      req.user = undefined;
      next();
      return;
    }
    const { rows } = await pool.query<ProfileRow>(
      `select id, email, full_name, avatar_url, onboarded, workspace_seeded,
              password_hash, created_at
       from profiles where id = $1`,
      [userId],
    );
    req.user = rows[0] ? rowToProfile(rows[0]) : undefined;
    if (!rows[0]) {
      delete req.session.userId;
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}
