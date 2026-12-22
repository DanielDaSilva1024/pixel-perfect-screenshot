import type {
  Computer,
  CustomerState,
  DailyReport,
  DateRangeQuery,
  ExtendSessionInput,
  LoginResult,
  Payment,
  ReduceSessionInput,
  Session,
  SessionActionInput,
  Settings,
  StartSessionInput,
  SystemStatus,
} from "@/types";

/** Contrato entre a interface e o backend local. Ver docs/API.md. */
export interface GtmApi {
  getStatus(): Promise<SystemStatus>;
  login(pin: string): Promise<LoginResult>;
  logout(): Promise<void>;
  getComputers(): Promise<Computer[]>;
  getActiveSessions(): Promise<Session[]>;
  getHistory(query: DateRangeQuery): Promise<Session[]>;
  startSession(input: StartSessionInput): Promise<Session>;
  pauseSession(input: SessionActionInput): Promise<Session>;
  resumeSession(input: SessionActionInput): Promise<Session>;
  extendSession(input: ExtendSessionInput): Promise<Session>;
  reduceSession(input: ReduceSessionInput): Promise<Session>;
  endSession(input: SessionActionInput): Promise<Session>;
  getSettings(): Promise<Settings>;
  updateSettings(patch: Partial<Settings>): Promise<Settings>;
  getDailyReport(): Promise<DailyReport>;
  getPayments(query: DateRangeQuery): Promise<Payment[]>;
  getCustomerState(): Promise<CustomerState>;
}
