import { createHash, randomBytes, randomUUID } from "node:crypto";
import { pool } from "../db.js";
import { config } from "../config.js";
import { sendMail } from "./mail.js";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24;
const RESEND_COOLDOWN_MS = 45_000;
const lastSentAt = new Map<string, number>();

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createRawToken(): string {
  return randomBytes(32).toString("base64url");
}

export function canResend(email: string): boolean {
  const last = lastSentAt.get(email) ?? 0;
  return Date.now() - last >= RESEND_COOLDOWN_MS;
}

function markSent(email: string): void {
  lastSentAt.set(email, Date.now());
}

export async function issueVerificationEmail(input: {
  userId: string;
  email: string;
  name: string;
}): Promise<void> {
  const rawToken = createRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await pool.query(
    `update email_verification_tokens
     set used_at = coalesce(used_at, now())
     where user_id = $1 and used_at is null`,
    [input.userId],
  );

  await pool.query(
    `insert into email_verification_tokens (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [randomUUID(), input.userId, tokenHash, expiresAt.toISOString()],
  );

  const verifyUrl = new URL("/verify-email", config.webOrigin);
  verifyUrl.searchParams.set("token", rawToken);

  const greeting = input.name.trim() || "there";
  const text = [
    `Hi ${greeting},`,
    "",
    "Confirm your Understudy account by opening this link:",
    verifyUrl.toString(),
    "",
    "This link expires in 24 hours. If you didn’t create an account, you can ignore this email.",
  ].join("\n");

  try {
    await sendMail({
      to: input.email,
      subject: "Confirm your Understudy account",
      text,
      html: `<p>Hi ${escapeHtml(greeting)},</p>
<p>Confirm your Understudy account by opening this link:</p>
<p><a href="${verifyUrl.toString()}">${verifyUrl.toString()}</a></p>
<p>This link expires in 24 hours. If you didn’t create an account, you can ignore this email.</p>`,
    });
  } catch (error) {
    console.error("[mail] verification send failed", error);
  }

  markSent(input.email);
}

export async function consumeVerificationToken(
  rawToken: string,
): Promise<string | null> {
  const tokenHash = hashToken(rawToken);
  const { rows } = await pool.query<{ user_id: string }>(
    `update email_verification_tokens
     set used_at = now()
     where token_hash = $1
       and used_at is null
       and expires_at > now()
     returning user_id`,
    [tokenHash],
  );
  return rows[0]?.user_id ?? null;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
