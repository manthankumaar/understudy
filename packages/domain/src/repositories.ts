import type {
  Flow,
  RecoveryProposal,
  Run,
  UserProfile,
} from "./types";

export interface FlowRepository {
  list(): Promise<Flow[]>;
  getById(id: string): Promise<Flow | null>;
  save(flow: Flow): Promise<Flow>;
  delete(id: string): Promise<void>;
  pause(id: string): Promise<Flow>;
  resume(id: string): Promise<Flow>;
}

export interface RunRepository {
  listByFlow(flowId: string): Promise<Run[]>;
  getById(runId: string): Promise<Run | null>;
  save(run: Run): Promise<Run>;
  listRecent(limit?: number): Promise<Run[]>;
}

export interface UserRepository {
  getCurrent(): Promise<UserProfile | null>;
  save(user: UserProfile): Promise<UserProfile>;
  clear(): Promise<void>;
}

export interface ScheduleService {
  computeNextRun(flow: Flow, from?: Date): Date | null;
}

export interface AutomationService {
  runNow(
    flowId: string,
    options?: {
      instant?: boolean;
    },
  ): Promise<Run>;
}

export interface TargetRecoveryService {
  proposeTarget(input: {
    flowId: string;
    fieldId: string;
    scenario?: string;
  }): Promise<RecoveryProposal | null>;
}

export interface AuthService {
  signIn(email: string, password: string): Promise<UserProfile>;
  signUp(name: string, email: string, password: string): Promise<UserProfile | { needsEmailConfirmation: true; email: string }>;
  signOut(): Promise<void>;
  signInWithGoogle(redirectTo?: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  resendVerification(email: string): Promise<void>;
  verifyEmail(token: string): Promise<UserProfile>;
  continueWithDemo(): Promise<UserProfile>;
  getSession(): Promise<UserProfile | null>;
}
