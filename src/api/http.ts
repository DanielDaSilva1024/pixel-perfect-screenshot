import { getApiBaseUrl, getAuthToken } from "./config";
import type { GtmApi } from "./contract";
import { ApiError, type ApiErrorCode } from "./errors";

const TIMEOUT_MS = 6000;

const KNOWN_CODES: ApiErrorCode[] = [
  "unauthorized",
  "invalid_pin",
  "validation",
  "database",
  "agent_unavailable",
  "not_found",
  "conflict",
  "missing_config",
];

function codeForStatus(status: number): ApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 403) return "invalid_pin";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  if (status === 503) return "agent_unavailable";
  return "unknown";
}

function readError(status: number, body: unknown): ApiError {
  let code = codeForStatus(status);
  let message: string | undefined;
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    const inner = (record["error"] ?? record["detail"]) as unknown;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      const e = inner as Record<string, unknown>;
      const c = e["code"];
      if (typeof c === "string" && (KNOWN_CODES as string[]).includes(c)) code = c as ApiErrorCode;
      const m = e["message"];
      if (typeof m === "string") message = m;
    } else if (typeof inner === "string") {
      message = inner;
    }
  }
  return new ApiError(code, message);
}

type Query = Record<string, string | undefined>;

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const url = new URL(`${getApiBaseUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getAuthToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      signal: controller.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError("network");
  } finally {
    clearTimeout(timer);
  }

  let payload: unknown = null;
  if (response.status !== 204) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }
  if (!response.ok) throw readError(response.status, payload);
  if (payload === null && response.status !== 204) {
    throw new ApiError("unknown", "Resposta inválida do servidor local.");
  }
  return payload as T;
}

export const httpApi: GtmApi = {
  getStatus: () => request("GET", "/api/status"),
  login: (pin) => request("POST", "/api/auth/login", { pin }),
  logout: () => request("POST", "/api/auth/logout"),
  getComputers: () => request("GET", "/api/computers"),
  getActiveSessions: () => request("GET", "/api/sessions/active"),
  getHistory: (q) => request("GET", "/api/sessions/history", undefined, { ...q }),
  startSession: (input) => request("POST", "/api/sessions/start", input),
  pauseSession: (input) => request("POST", "/api/sessions/pause", input),
  resumeSession: (input) => request("POST", "/api/sessions/resume", input),
  extendSession: (input) => request("POST", "/api/sessions/extend", input),
  reduceSession: (input) => request("POST", "/api/sessions/reduce", input),
  endSession: (input) => request("POST", "/api/sessions/end", input),
  getSettings: () => request("GET", "/api/settings"),
  updateSettings: (patch) => request("PUT", "/api/settings", patch),
  getDailyReport: () => request("GET", "/api/reports/daily"),
  getPayments: (q) => request("GET", "/api/payments", undefined, { ...q }),
  getCustomerState: () => request("GET", "/api/customer/state"),
};
