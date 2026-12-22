export type ApiErrorCode =
  | "network"
  | "unauthorized"
  | "invalid_pin"
  | "validation"
  | "database"
  | "agent_unavailable"
  | "not_found"
  | "conflict"
  | "missing_config"
  | "unknown";

const DEFAULT_MESSAGES: Record<ApiErrorCode, string> = {
  network: "Sem ligação ao servidor local. Verifica se o Game Time Manager está a correr.",
  unauthorized: "A sessão de administrador expirou. Entra novamente com o PIN.",
  invalid_pin: "PIN incorreto.",
  validation: "Os dados introduzidos não são válidos.",
  database: "Erro na base de dados local. A operação não foi guardada.",
  agent_unavailable: "O Agente Windows não está disponível neste computador.",
  not_found: "A sessão já não existe ou foi terminada.",
  conflict: "A operação não é possível no estado atual da sessão.",
  missing_config: "Falta configuração no servidor local.",
  unknown: "Ocorreu um erro inesperado.",
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message?: string) {
    super(message && message.trim() ? message : DEFAULT_MESSAGES[code]);
    this.name = "ApiError";
    this.code = code;
    if (code === "unauthorized" && typeof window !== "undefined") {
      window.dispatchEvent(new Event("gtm:unauthorized"));
    }
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return DEFAULT_MESSAGES.unknown;
}

export function isNetworkError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "network";
}
