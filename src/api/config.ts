/**
 * Configuração da ligação ao backend local.
 *
 * Modo "mock": API simulada no navegador, só para desenvolvimento da interface.
 * Modo "live": pedidos reais ao backend FastAPI instalado no computador.
 */
export type ApiMode = "mock" | "live";

const envMode = import.meta.env["VITE_API_MODE"] as string | undefined;

export const API_MODE: ApiMode =
  envMode === "mock" ? "mock" : envMode === "live" ? "live" : import.meta.env.DEV ? "mock" : "live";

export const IS_MOCK = API_MODE === "mock";

export const DEFAULT_API_BASE_URL =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "http://127.0.0.1:8000";

const BASE_URL_KEY = "gtm.apiBaseUrl";

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return DEFAULT_API_BASE_URL;
  const stored = window.localStorage.getItem(BASE_URL_KEY);
  return (stored && stored.trim() ? stored : DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export function setApiBaseUrl(url: string): void {
  const clean = url.trim().replace(/\/+$/, "");
  if (!clean || clean === DEFAULT_API_BASE_URL) window.localStorage.removeItem(BASE_URL_KEY);
  else window.localStorage.setItem(BASE_URL_KEY, clean);
}

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}
