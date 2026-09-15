import type { UserProfile } from "@understudy/domain";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: UserProfile;
    }
  }
}

export {};
