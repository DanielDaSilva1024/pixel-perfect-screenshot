import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api } from "@/api";
import { setAuthToken } from "@/api/config";

const TOKEN_KEY = "gtm.adminToken";

interface AuthContextValue {
  /** false até o navegador ter lido o estado guardado. */
  ready: boolean;
  isAuthenticated: boolean;
  login: (pin: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Sessão do administrador. O PIN nunca é guardado: é enviado ao backend local,
 * que devolve um token temporário mantido apenas enquanto o navegador estiver aberto.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const apply = useCallback((next: string | null) => {
    setAuthToken(next);
    setToken(next);
    if (next) window.sessionStorage.setItem(TOKEN_KEY, next);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  }, []);

  useEffect(() => {
    const stored = window.sessionStorage.getItem(TOKEN_KEY);
    setAuthToken(stored);
    setToken(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      apply(null);
      queryClient.removeQueries({ queryKey: ["gtm", "admin"] });
    };
    window.addEventListener("gtm:unauthorized", onUnauthorized);
    return () => window.removeEventListener("gtm:unauthorized", onUnauthorized);
  }, [apply, queryClient]);

  const login = useCallback(
    async (pin: string) => {
      const result = await api.login(pin);
      apply(result.token);
    },
    [apply],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // mesmo sem resposta do servidor, a sessão local é fechada
    }
    apply(null);
    queryClient.removeQueries({ queryKey: ["gtm", "admin"] });
  }, [apply, queryClient]);

  const value = useMemo(
    () => ({ ready, isAuthenticated: token !== null, login, logout }),
    [ready, token, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth tem de ser usado dentro de AuthProvider");
  return ctx;
}
