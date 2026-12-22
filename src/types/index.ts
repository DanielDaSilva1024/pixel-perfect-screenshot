/** Tipos partilhados entre a interface e o backend local (FastAPI). */

export type ComputerStatus = "available" | "occupied" | "warning" | "expired" | "offline";
export type SessionStatus = "active" | "paused" | "expired" | "ended";
export type SessionMode = "manual" | "payment";
export type ThemeName = "dark" | "light";

export interface Session {
  id: string;
  computer_id: string;
  computer_name: string;
  status: SessionStatus;
  mode: SessionMode;
  /** ISO 8601 */
  started_at: string;
  /** ISO 8601; null quando a sessão está em pausa ou terminada. */
  expected_end_at: string | null;
  ended_at: string | null;
  purchased_seconds: number;
  /** Calculado pelo backend no momento da resposta. */
  remaining_seconds: number;
  /** Tempo realmente utilizado, em segundos. */
  elapsed_seconds: number;
  amount_paid: number;
  hourly_price: number;
}

export interface Computer {
  id: string;
  name: string;
  status: ComputerStatus;
  agent_online: boolean;
  session: Session | null;
}

export interface SystemStatus {
  backend: "online";
  agent: "online" | "offline";
  database: "ok" | "error";
  version: string;
  server_time: string;
  center_name: string;
}

export interface Settings {
  center_name: string;
  computer_name: string;
  currency: string;
  hourly_price: number;
  /** Minutos antes do fim em que os avisos são mostrados. */
  warning_minutes: number[];
  welcome_message: string;
  theme: ThemeName;
  /** Pedir o PIN antes de terminar, prolongar ou reduzir uma sessão. */
  confirm_pin_sensitive: boolean;
}

export interface Payment {
  id: string;
  session_id: string;
  computer_id: string;
  computer_name: string;
  amount: number;
  seconds: number;
  kind: "start" | "extend";
  created_at: string;
}

export interface DailyReport {
  date: string;
  revenue: number;
  seconds_sold: number;
  sessions_count: number;
}

export interface CustomerState {
  center_name: string;
  computer_name: string;
  welcome_message: string;
  warning_minutes: number[];
  session: Pick<
    Session,
    "status" | "remaining_seconds" | "purchased_seconds" | "expected_end_at"
  > | null;
}

export interface TimePurchaseInput {
  mode: SessionMode;
  /** Obrigatório quando mode = "manual". */
  minutes?: number;
  /** Obrigatório quando mode = "payment". */
  amount_paid?: number;
}

export interface StartSessionInput extends TimePurchaseInput {
  computer_id: string;
}

export interface ExtendSessionInput extends TimePurchaseInput {
  session_id: string;
  admin_pin?: string;
}

export interface ReduceSessionInput {
  session_id: string;
  minutes: number;
  admin_pin?: string;
}

export interface SessionActionInput {
  session_id: string;
  admin_pin?: string;
}

export interface DateRangeQuery {
  /** ISO 8601 (inclusive) */
  from?: string;
  /** ISO 8601 (exclusive) */
  to?: string;
  q?: string;
}

export interface LoginResult {
  token: string;
}
