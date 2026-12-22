import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import type { DateRangeQuery, Settings } from "@/types";

/**
 * Todas as leituras são feitas no navegador: o backend é local (127.0.0.1) e só o
 * computador da casa de jogos lhe chega, por isso não há carregamento no servidor.
 */
const admin = ["gtm", "admin"] as const;

export const keys = {
  status: ["gtm", "status"] as const,
  customer: ["gtm", "customer"] as const,
  admin,
  computers: [...admin, "computers"] as const,
  settings: [...admin, "settings"] as const,
  daily: [...admin, "daily"] as const,
  history: (q: DateRangeQuery) => [...admin, "history", q] as const,
  payments: (q: DateRangeQuery) => [...admin, "payments", q] as const,
};

export function useStatus() {
  return useQuery({
    queryKey: keys.status,
    queryFn: () => api.getStatus(),
    refetchInterval: 5000,
    retry: false,
  });
}

export function useComputers(enabled = true) {
  return useQuery({
    queryKey: keys.computers,
    queryFn: () => api.getComputers(),
    refetchInterval: 2000,
    retry: false,
    enabled,
  });
}

export function useSettings(enabled = true) {
  return useQuery({
    queryKey: keys.settings,
    queryFn: () => api.getSettings(),
    retry: false,
    enabled,
  });
}

export function useDailyReport() {
  return useQuery({
    queryKey: keys.daily,
    queryFn: () => api.getDailyReport(),
    refetchInterval: 10000,
    retry: false,
  });
}

export function useHistory(query: DateRangeQuery) {
  return useQuery({
    queryKey: keys.history(query),
    queryFn: () => api.getHistory(query),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePayments(query: DateRangeQuery) {
  return useQuery({
    queryKey: keys.payments(query),
    queryFn: () => api.getPayments(query),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useCustomerState() {
  return useQuery({
    queryKey: keys.customer,
    queryFn: () => api.getCustomerState(),
    refetchInterval: 2000,
    retry: false,
  });
}

/** Mutação que volta a ler tudo do backend quando termina com sucesso. */
function useGtmMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gtm"] }),
  });
}

export const useStartSession = () => useGtmMutation(api.startSession);
export const usePauseSession = () => useGtmMutation(api.pauseSession);
export const useResumeSession = () => useGtmMutation(api.resumeSession);
export const useExtendSession = () => useGtmMutation(api.extendSession);
export const useReduceSession = () => useGtmMutation(api.reduceSession);
export const useEndSession = () => useGtmMutation(api.endSession);
export const useUpdateSettings = () =>
  useGtmMutation((patch: Partial<Settings>) => api.updateSettings(patch));
