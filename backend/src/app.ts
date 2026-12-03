import express from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { config } from "./config.js";
import { pool } from "./db.js";
import { loadSessionUser } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { flowsRouter } from "./routes/flows.js";
import { runsRouter } from "./routes/runs.js";
import { workspaceRouter } from "./routes/workspace.js";
import { onboardingRouter } from "./routes/onboarding.js";

const PgSession = connectPgSimple(session);

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(
    cors({
      origin: config.isProd
        ? config.webOrigin
        : [config.webOrigin, "http://localhost:3000", "http://127.0.0.1:3000"],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
      }),
      name: config.cookieName,
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.isProd,
        maxAge: 1000 * 60 * 60 * 24 * 14,
      },
    }),
  );
  app.use(loadSessionUser);

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRouter);
  app.use("/flows", flowsRouter);
  app.use("/runs", runsRouter);
  app.use("/workspace", workspaceRouter);
  app.use("/onboarding", onboardingRouter);

  app.use(errorHandler);
  return app;
}
