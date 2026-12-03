import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { config, isGoogleAuthEnabled } from "../config.js";
import { pool } from "../db.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { rowToProfile, type ProfileRow } from "../lib/mappers.js";
import {
  buildGoogleAuthUrl,
  createOAuthState,
  exchangeGoogleCode,
  fetchGoogleUser,
  safeNextPath,
} from "../lib/google-oauth.js";
import { requireAuth } from "../middleware/auth.js";
import {
  canResend,
  consumeVerificationToken,
  issueVerificationEmail,
} from "../lib/email-verification.js";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
  name: z.string().min(1).optional(),
});

const emailOnlySchema = z.object({
  email: z.email(),
});

const tokenSchema = z.object({
  token: z.string().min(10),
});

const PROFILE_SELECT = `id, email, full_name, avatar_url, onboarded, workspace_seeded,
              password_hash, google_sub, created_at, email_verified_at`;

authRouter.get("/providers", (_req, res) => {
  res.json({ google: isGoogleAuthEnabled() });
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
       returning ${PROFILE_SELECT}`,
      [id, email, name, passwordHash],
    );
    const profile = rows[0]!;
    await issueVerificationEmail({
      userId: profile.id,
      email,
      name,
    });

    res.status(201).json({ needsEmailConfirmation: true, email });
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
      `select ${PROFILE_SELECT}
       from profiles where email = $1`,
      [email],
    );
    const row = rows[0];
    if (!row) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    if (!row.password_hash) {
      res.status(401).json({
        error: row.google_sub
          ? "This account uses Google sign-in. Continue with Google instead."
          : "Invalid email or password.",
      });
      return;
    }
    const ok = await verifyPassword(parsed.data.password, row.password_hash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }
    if (!row.email_verified_at) {
      res.status(403).json({
        error: "Confirm your email before signing in.",
        code: "email_unverified",
      });
      return;
    }
    req.session.userId = row.id;
    res.json({ user: rowToProfile(row) });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/google", (req, res, next) => {
  if (!isGoogleAuthEnabled()) {
    const dest = new URL("/sign-in", config.webOrigin);
    dest.searchParams.set("error", "google_not_configured");
    res.redirect(dest.toString());
    return;
  }

  const state = createOAuthState();
  const nextPath = safeNextPath(req.query.next);
  req.session.oauthState = state;
  req.session.oauthNext = nextPath;
  req.session.save((err) => {
    if (err) {
      next(err);
      return;
    }
    res.redirect(buildGoogleAuthUrl(state));
  });
});

authRouter.get("/google/callback", async (req, res, next) => {
  try {
    if (!isGoogleAuthEnabled()) {
      res.redirect(`${config.webOrigin}/sign-in?error=google_not_configured`);
      return;
    }

    const errorParam = typeof req.query.error === "string" ? req.query.error : null;
    if (errorParam) {
      const dest = new URL("/sign-in", config.webOrigin);
      dest.searchParams.set("error", "google_denied");
      res.redirect(dest.toString());
      return;
    }

    const code = typeof req.query.code === "string" ? req.query.code : null;
    const state = typeof req.query.state === "string" ? req.query.state : null;
    const expected = req.session.oauthState;
    const nextPath = safeNextPath(req.session.oauthNext);

    delete req.session.oauthState;
    delete req.session.oauthNext;

    if (!code || !state || !expected || state !== expected) {
      const dest = new URL("/sign-in", config.webOrigin);
      dest.searchParams.set("error", "google_state");
      res.redirect(dest.toString());
      return;
    }

    const accessToken = await exchangeGoogleCode(code);
    const googleUser = await fetchGoogleUser(accessToken);
    const email = googleUser.email.trim().toLowerCase();
    const name =
      googleUser.name?.trim() ||
      email.split("@")[0] ||
      "User";
    const avatarUrl = googleUser.picture ?? null;

    const bySub = await pool.query<ProfileRow>(
      `select ${PROFILE_SELECT} from profiles where google_sub = $1`,
      [googleUser.sub],
    );

    let profile = bySub.rows[0];

    if (!profile) {
      const byEmail = await pool.query<ProfileRow>(
        `select ${PROFILE_SELECT} from profiles where email = $1`,
        [email],
      );
      const existing = byEmail.rows[0];
      if (existing) {
        const { rows } = await pool.query<ProfileRow>(
          `update profiles
           set google_sub = $1,
               full_name = coalesce(nullif(full_name, ''), $2),
               avatar_url = coalesce(avatar_url, $3),
               email_verified_at = coalesce(email_verified_at, now()),
               updated_at = now()
           where id = $4
           returning ${PROFILE_SELECT}`,
          [googleUser.sub, name, avatarUrl, existing.id],
        );
        profile = rows[0];
      } else {
        const id = randomUUID();
        const { rows } = await pool.query<ProfileRow>(
          `insert into profiles (
             id, email, full_name, avatar_url, google_sub, password_hash,
             onboarded, workspace_seeded, email_verified_at
           ) values ($1, $2, $3, $4, $5, null, false, false, now())
           returning ${PROFILE_SELECT}`,
          [id, email, name, avatarUrl, googleUser.sub],
        );
        profile = rows[0];
      }
    } else if (!profile.email_verified_at) {
      const { rows } = await pool.query<ProfileRow>(
        `update profiles
         set email_verified_at = now(), updated_at = now()
         where id = $1
         returning ${PROFILE_SELECT}`,
        [profile.id],
      );
      profile = rows[0];
    }

    if (!profile) {
      throw new Error("Failed to upsert Google profile");
    }

    req.session.userId = profile.id;
    req.session.save((err) => {
      if (err) {
        next(err);
        return;
      }
      res.redirect(new URL(nextPath, config.webOrigin).toString());
    });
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

authRouter.post("/verify-email", async (req, res, next) => {
  try {
    const parsed = tokenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "This confirmation link is invalid or has expired." });
      return;
    }
    const userId = await consumeVerificationToken(parsed.data.token.trim());
    if (!userId) {
      res.status(400).json({ error: "This confirmation link is invalid or has expired." });
      return;
    }

    const { rows } = await pool.query<ProfileRow>(
      `update profiles
       set email_verified_at = coalesce(email_verified_at, now()),
           updated_at = now()
       where id = $1
       returning ${PROFILE_SELECT}`,
      [userId],
    );
    const profile = rows[0];
    if (!profile) {
      res.status(400).json({ error: "This confirmation link is invalid or has expired." });
      return;
    }

    req.session.userId = profile.id;
    res.json({ user: rowToProfile(profile) });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/resend-verification", async (req, res, next) => {
  try {
    const parsed = emailOnlySchema.safeParse(req.body);
    if (!parsed.success) {
      res.json({ ok: true });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    if (!canResend(email)) {
      res.json({ ok: true });
      return;
    }

    const { rows } = await pool.query<ProfileRow>(
      `select ${PROFILE_SELECT} from profiles where email = $1`,
      [email],
    );
    const row = rows[0];
    if (row?.password_hash && !row.email_verified_at) {
      await issueVerificationEmail({
        userId: row.id,
        email,
        name: row.full_name ?? email.split("@")[0] ?? "there",
      });
    }

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/forgot-password", (_req, res) => {
  res.status(501).json({
    error: "Password reset email is not configured yet. Contact support or create a new account.",
  });
});

authRouter.post("/reset-password", (_req, res) => {
  res.status(501).json({ error: "Password reset is not available yet." });
});
