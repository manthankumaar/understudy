import { config as loadEnv } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(root, "../.env") });
loadEnv({ path: resolve(root, "../.env.local"), override: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  sessionSecret: required("SESSION_SECRET"),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  cookieName: process.env.COOKIE_NAME ?? "understudy.sid",
  isProd: process.env.NODE_ENV === "production",
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ??
      `http://localhost:${process.env.PORT ?? 4000}/auth/google/callback`,
  },
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  mailFrom: process.env.MAIL_FROM ?? "Understudy <noreply@understudy.dev>",
  /** Only this mailbox receives starter demo checks. Everyone else starts empty. */
  demoWorkspaceEmail: (
    process.env.DEMO_WORKSPACE_EMAIL ?? "maxmanthan111@gmail.com"
  )
    .trim()
    .toLowerCase(),
};

export function isGoogleAuthEnabled(): boolean {
  return Boolean(config.google.clientId && config.google.clientSecret);
}
