import { IS_MOCK } from "./config";
import type { GtmApi } from "./contract";
import { httpApi } from "./http";

/**
 * A API simulada só é carregada em modo de desenvolvimento (ou com VITE_API_MODE=mock).
 * Em produção todos os pedidos vão para o backend local e nunca são simulados.
 */
let implementation: Promise<GtmApi> | null = null;

function resolve(): Promise<GtmApi> {
  implementation ??= IS_MOCK ? import("./mock").then((m) => m.mockApi) : Promise.resolve(httpApi);
  return implementation;
}

export const api = new Proxy({} as GtmApi, {
  get(_target, key) {
    return async (...args: unknown[]) => {
      const impl = (await resolve()) as unknown as Record<string, (...a: unknown[]) => unknown>;
      const method = impl[String(key)];
      if (!method) throw new Error(`Método de API desconhecido: ${String(key)}`);
      return method(...args);
    };
  },
});

export { ApiError, errorMessage, isNetworkError } from "./errors";
export { API_MODE, IS_MOCK } from "./config";
export type { GtmApi } from "./contract";
