import { Router } from "express";
import { pool } from "../db.js";
import { rowToProfile, type ProfileRow } from "../lib/mappers.js";
import { requireAuth } from "../middleware/auth.js";

export const onboardingRouter = Router();

onboardingRouter.use(requireAuth);

onboardingRouter.post("/complete", async (req, res, next) => {
  try {
    const { rows } = await pool.query<ProfileRow>(
      `update profiles
       set onboarded = true, updated_at = now()
       where id = $1
       returning id, email, full_name, avatar_url, onboarded, workspace_seeded,
                 password_hash, created_at`,
      [req.user!.id],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json({ user: rowToProfile(rows[0]) });
  } catch (error) {
    next(error);
  }
});
