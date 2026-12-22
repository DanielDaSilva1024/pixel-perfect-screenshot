/**
 * API SIMULADA — apenas para desenvolvimento da interface.
 *
 * Imita o backend local dentro do navegador (dados em localStorage) para permitir testar
 * sessões, temporizador, pagamentos, avisos, expiração e histórico sem o backend Python.
 * Nunca é usada em produção: ver src/api/config.ts.
 */
import { costForMinutes, secondsForPayment } from "@/utils/pricing";
import type {
  Computer,
  ComputerStatus,
  Payment,
  Session,
  SessionMode,
  SessionStatus,
  Settings,
  TimePurchaseInput,
} from "@/types";

import { getAuthToken } from "./config";
import type { GtmApi } from "./contract";
import { ApiError } from "./errors";

/** PIN da API simulada. O PIN real vive apenas no backend local. */
export const MOCK_PIN = "1234";

const DB_KEY = "gtm.mock.db.v1";
const LATENCY_MS = 120;

interface RawSession {
  id: string;
  computer_id: string;
  mode: SessionMode;
  started_at: number;
  purchased_seconds: number;
  paused_at: number | null;
  paused_total_ms: number;
  ended_at: number | null;
  amount_paid: number;
  hourly_price: number;
}

interface RawPayment {
  id: string;
  session_id: string;
  computer_id: string;
  amount: number;
  seconds: number;
  kind: "start" | "extend";
  created_at: number;
}

interface MockDb {
  settings: Settings;
  computers: { id: string; agent_online: boolean }[];
  sessions: RawSession[];
  payments: RawPayment[];
  tokens: string[];
  clock_offset_ms: number;
  backend_down: boolean;
}

const uid = () => Math.random().toString(36).slice(2, 10);

function seed(): MockDb {
  const now = Date.now();
  const hour = 3_600_000;
  const sessions: RawSession[] = [];
  const payments: RawPayment[] = [];
  const samples: [number, number, number][] = [
    // [horas atrás, minutos comprados, minutos usados]
    [3, 60, 60],
    [5, 30, 30],
    [26, 120, 120],
    [29, 60, 42],
    [50, 30, 30],
    [75, 90, 90],
    [122, 60, 60],
    [200, 45, 45],
  ];
  for (const [hoursAgo, bought, used] of samples) {
    const id = uid();
    const started = now - hoursAgo * hour;
    const amount = costForMinutes(bought, 500);
    sessions.push({
      id,
      computer_id: "pc-1",
      mode: "payment",
      started_at: started,
      purchased_seconds: bought * 60,
      paused_at: null,
      paused_total_ms: 0,
      ended_at: started + used * 60_000,
      amount_paid: amount,
      hourly_price: 500,
    });
    payments.push({
      id: uid(),
      session_id: id,
      computer_id: "pc-1",
      amount,
      seconds: bought * 60,
      kind: "start",
      created_at: started,
    });
  }
  return {
    settings: {
      center_name: "Game Center",
      computer_name: "PC 01",
      currency: "Kz",
      hourly_price: 500,
      warning_minutes: [10, 5, 1],
      welcome_message: "Bom jogo!",
      theme: "dark",
      confirm_pin_sensitive: true,
    },
    computers: [{ id: "pc-1", agent_online: true }],
    sessions,
    payments,
    tokens: [],
    clock_offset_ms: 0,
    backend_down: false,
  };
}

function read(): MockDb {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as MockDb;
  } catch {
    // dados corrompidos: recomeça
  }
  const db = seed();
  write(db);
  return db;
}

function write(db: MockDb): void {
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

const clock = (db: MockDb) => Date.now() + db.clock_offset_ms;

function rawElapsedMs(s: RawSession, now: number): number {
  return (s.ended_at ?? s.paused_at ?? now) - s.started_at - s.paused_total_ms;
}

/** Quando o tempo acaba, o relógio da sessão deixa de contar (fica "expirada"). */
function freezeExpired(db: MockDb, now: number): void {
  for (const s of db.sessions) {
    if (s.ended_at !== null) continue;
    const over = rawElapsedMs(s, now) - s.purchased_seconds * 1000;
    if (over > 0) s.paused_total_ms += over;
  }
}

function load(): { db: MockDb; now: number } {
  const db = read();
  const now = clock(db);
  freezeExpired(db, now);
  return { db, now };
}

function computerName(db: MockDb, id: string): string {
  const index = db.computers.findIndex((c) => c.id === id);
  return index <= 0 ? db.settings.computer_name : `PC ${String(index + 1).padStart(2, "0")}`;
}

function toSession(db: MockDb, s: RawSession, now: number): Session {
  const elapsed = Math.min(
    s.purchased_seconds,
    Math.max(0, Math.floor(rawElapsedMs(s, now) / 1000)),
  );
  const remaining = s.ended_at !== null ? 0 : s.purchased_seconds - elapsed;
  const status: SessionStatus =
    s.ended_at !== null
      ? "ended"
      : remaining <= 0
        ? "expired"
        : s.paused_at !== null
          ? "paused"
          : "active";
  return {
    id: s.id,
    computer_id: s.computer_id,
    computer_name: computerName(db, s.computer_id),
    status,
    mode: s.mode,
    started_at: new Date(s.started_at).toISOString(),
    expected_end_at: status === "active" ? new Date(now + remaining * 1000).toISOString() : null,
    ended_at: s.ended_at !== null ? new Date(s.ended_at).toISOString() : null,
    purchased_seconds: s.purchased_seconds,
    remaining_seconds: remaining,
    elapsed_seconds: elapsed,
    amount_paid: s.amount_paid,
    hourly_price: s.hourly_price,
  };
}

function openSession(db: MockDb, computerId: string): RawSession | undefined {
  return db.sessions.find((s) => s.computer_id === computerId && s.ended_at === null);
}

function toComputer(db: MockDb, c: MockDb["computers"][number], now: number): Computer {
  const raw = openSession(db, c.id);
  const session = raw ? toSession(db, raw, now) : null;
  const warnAt = Math.max(0, ...db.settings.warning_minutes) * 60;
  let status: ComputerStatus = "available";
  if (!c.agent_online) status = "offline";
  else if (session?.status === "expired") status = "expired";
  else if (session && session.remaining_seconds <= warnAt) status = "warning";
  else if (session) status = "occupied";
  return { id: c.id, name: computerName(db, c.id), status, agent_online: c.agent_online, session };
}

function requireAuth(db: MockDb): void {
  const token = getAuthToken();
  if (!token || !db.tokens.includes(token)) throw new ApiError("unauthorized");
}

function requirePin(db: MockDb, pin: string | undefined): void {
  if (db.settings.confirm_pin_sensitive && pin !== MOCK_PIN) throw new ApiError("invalid_pin");
}

function findOpen(db: MockDb, sessionId: string): RawSession {
  const s = db.sessions.find((x) => x.id === sessionId && x.ended_at === null);
  if (!s) throw new ApiError("not_found");
  return s;
}

function purchase(
  input: TimePurchaseInput,
  hourlyPrice: number,
): { seconds: number; amount: number } {
  if (input.mode === "payment") {
    const amount = Number(input.amount_paid);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ApiError("validation", "O valor do pagamento tem de ser superior a 0 Kz.");
    }
    const seconds = secondsForPayment(amount, hourlyPrice);
    if (seconds < 60) {
      throw new ApiError("validation", "O valor é insuficiente para comprar 1 minuto de jogo.");
    }
    return { seconds, amount: Math.round(amount) };
  }
  const minutes = Number(input.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    throw new ApiError("validation", "A duração tem de estar entre 1 e 1440 minutos.");
  }
  return { seconds: minutes * 60, amount: costForMinutes(minutes, hourlyPrice) };
}

function inRange(time: number, from?: string, to?: string): boolean {
  if (from && time < new Date(from).getTime()) return false;
  if (to && time >= new Date(to).getTime()) return false;
  return true;
}

function startOfToday(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

async function run<T>(options: { auth: boolean }, fn: (db: MockDb, now: number) => T): Promise<T> {
  await new Promise((r) => setTimeout(r, LATENCY_MS));
  const { db, now } = load();
  if (db.backend_down) throw new ApiError("network");
  if (options.auth) requireAuth(db);
  const result = fn(db, now);
  write(db);
  return result;
}

const AUTH = { auth: true };
const PUBLIC = { auth: false };

export const mockApi: GtmApi = {
  getStatus: () =>
    run(PUBLIC, (db, now) => ({
      backend: "online" as const,
      agent: db.computers.every((c) => c.agent_online) ? ("online" as const) : ("offline" as const),
      database: "ok" as const,
      version: "simulado",
      server_time: new Date(now).toISOString(),
      center_name: db.settings.center_name,
    })),

  login: (pin) =>
    run(PUBLIC, (db) => {
      if (pin !== MOCK_PIN) throw new ApiError("invalid_pin");
      const token = `mock-${uid()}${uid()}`;
      db.tokens = [...db.tokens.slice(-9), token];
      return { token };
    }),

  logout: () =>
    run(PUBLIC, (db) => {
      const token = getAuthToken();
      db.tokens = db.tokens.filter((t) => t !== token);
    }),

  getComputers: () => run(AUTH, (db, now) => db.computers.map((c) => toComputer(db, c, now))),

  getActiveSessions: () =>
    run(AUTH, (db, now) =>
      db.sessions.filter((s) => s.ended_at === null).map((s) => toSession(db, s, now)),
    ),

  getHistory: (query) =>
    run(AUTH, (db, now) => {
      const q = query.q?.trim().toLowerCase();
      return db.sessions
        .filter((s) => inRange(s.started_at, query.from, query.to))
        .map((s) => toSession(db, s, now))
        .filter(
          (s) =>
            !q || s.computer_name.toLowerCase().includes(q) || String(s.amount_paid).includes(q),
        )
        .sort((a, b) => b.started_at.localeCompare(a.started_at));
    }),

  startSession: (input) =>
    run(AUTH, (db, now) => {
      const computer = db.computers.find((c) => c.id === input.computer_id);
      if (!computer) throw new ApiError("not_found", "Computador não encontrado.");
      if (!computer.agent_online) throw new ApiError("agent_unavailable");
      if (openSession(db, computer.id)) {
        throw new ApiError("conflict", "Este computador já tem uma sessão em curso.");
      }
      const price = db.settings.hourly_price;
      if (!(price > 0)) throw new ApiError("missing_config", "Define primeiro o preço por hora.");
      const { seconds, amount } = purchase(input, price);
      const raw: RawSession = {
        id: uid(),
        computer_id: computer.id,
        mode: input.mode,
        started_at: now,
        purchased_seconds: seconds,
        paused_at: null,
        paused_total_ms: 0,
        ended_at: null,
        amount_paid: amount,
        hourly_price: price,
      };
      db.sessions.push(raw);
      db.payments.push({
        id: uid(),
        session_id: raw.id,
        computer_id: computer.id,
        amount,
        seconds,
        kind: "start",
        created_at: now,
      });
      return toSession(db, raw, now);
    }),

  pauseSession: (input) =>
    run(AUTH, (db, now) => {
      const s = findOpen(db, input.session_id);
      if (s.paused_at !== null || toSession(db, s, now).status !== "active") {
        throw new ApiError("conflict", "Só é possível pausar uma sessão ativa.");
      }
      s.paused_at = now;
      return toSession(db, s, now);
    }),

  resumeSession: (input) =>
    run(AUTH, (db, now) => {
      const s = findOpen(db, input.session_id);
      if (s.paused_at === null) throw new ApiError("conflict", "A sessão não está em pausa.");
      s.paused_total_ms += now - s.paused_at;
      s.paused_at = null;
      return toSession(db, s, now);
    }),

  extendSession: (input) =>
    run(AUTH, (db, now) => {
      requirePin(db, input.admin_pin);
      const s = findOpen(db, input.session_id);
      const { seconds, amount } = purchase(input, db.settings.hourly_price);
      s.purchased_seconds += seconds;
      s.amount_paid += amount;
      db.payments.push({
        id: uid(),
        session_id: s.id,
        computer_id: s.computer_id,
        amount,
        seconds,
        kind: "extend",
        created_at: now,
      });
      return toSession(db, s, now);
    }),

  reduceSession: (input) =>
    run(AUTH, (db, now) => {
      requirePin(db, input.admin_pin);
      const s = findOpen(db, input.session_id);
      const minutes = Number(input.minutes);
      if (!Number.isInteger(minutes) || minutes < 1) {
        throw new ApiError("validation", "Indica quantos minutos queres remover.");
      }
      const used = toSession(db, s, now).elapsed_seconds;
      s.purchased_seconds = Math.max(used, s.purchased_seconds - minutes * 60);
      return toSession(db, s, now);
    }),

  endSession: (input) =>
    run(AUTH, (db, now) => {
      requirePin(db, input.admin_pin);
      const s = findOpen(db, input.session_id);
      if (s.paused_at !== null) {
        s.paused_total_ms += now - s.paused_at;
        s.paused_at = null;
      }
      s.ended_at = now;
      return toSession(db, s, now);
    }),

  getSettings: () => run(AUTH, (db) => db.settings),

  updateSettings: (patch) =>
    run(AUTH, (db) => {
      if (patch.hourly_price !== undefined && !(patch.hourly_price > 0)) {
        throw new ApiError("validation", "O preço por hora tem de ser superior a 0 Kz.");
      }
      if (patch.center_name !== undefined && !patch.center_name.trim()) {
        throw new ApiError("validation", "O nome da casa de jogos é obrigatório.");
      }
      db.settings = { ...db.settings, ...patch };
      return db.settings;
    }),

  getDailyReport: () =>
    run(AUTH, (db, now) => {
      const start = startOfToday(now);
      const today = db.payments.filter((p) => p.created_at >= start);
      return {
        date: new Date(start).toISOString(),
        revenue: today.reduce((sum, p) => sum + p.amount, 0),
        seconds_sold: today.reduce((sum, p) => sum + p.seconds, 0),
        sessions_count: db.sessions.filter((s) => s.started_at >= start).length,
      };
    }),

  getPayments: (query) =>
    run(AUTH, (db) =>
      db.payments
        .filter((p) => inRange(p.created_at, query.from, query.to))
        .sort((a, b) => b.created_at - a.created_at)
        .map((p): Payment => ({
          id: p.id,
          session_id: p.session_id,
          computer_id: p.computer_id,
          computer_name: computerName(db, p.computer_id),
          amount: p.amount,
          seconds: p.seconds,
          kind: p.kind,
          created_at: new Date(p.created_at).toISOString(),
        })),
    ),

  getCustomerState: () =>
    run(PUBLIC, (db, now) => {
      const first = db.computers[0];
      const raw = first ? openSession(db, first.id) : undefined;
      const session = raw ? toSession(db, raw, now) : null;
      return {
        center_name: db.settings.center_name,
        computer_name: db.settings.computer_name,
        welcome_message: db.settings.welcome_message,
        warning_minutes: db.settings.warning_minutes,
        session: session
          ? {
              status: session.status,
              remaining_seconds: session.remaining_seconds,
              purchased_seconds: session.purchased_seconds,
              expected_end_at: session.expected_end_at,
            }
          : null,
      };
    }),
};

/** Ferramentas de teste da API simulada (não existem no backend real). */
export const mockControls = {
  /** Avança o relógio simulado para testar avisos e expiração. */
  advance(seconds: number): void {
    const db = read();
    db.clock_offset_ms += seconds * 1000;
    write(db);
  },
  setAgentOnline(online: boolean): void {
    const db = read();
    db.computers = db.computers.map((c) => ({ ...c, agent_online: online }));
    write(db);
  },
  setBackendDown(down: boolean): void {
    const db = read();
    db.backend_down = down;
    write(db);
  },
  state(): { agentOnline: boolean; backendDown: boolean } {
    const db = read();
    return { agentOnline: db.computers.every((c) => c.agent_online), backendDown: db.backend_down };
  },
  reset(): void {
    window.localStorage.removeItem(DB_KEY);
  },
};
