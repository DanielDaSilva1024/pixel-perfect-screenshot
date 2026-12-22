import { useEffect, useState } from "react";

/** Relógio local que atualiza a cada segundo (0 antes de o navegador arrancar). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * Tempo restante a mostrar entre duas sincronizações com o backend.
 * O valor do backend é sempre a referência; aqui só se desconta o tempo passado
 * desde a última resposta, para o temporizador avançar segundo a segundo.
 */
export function liveRemaining(
  session: { status: string; remaining_seconds: number },
  syncedAt: number,
  now: number,
): number {
  if (session.status !== "active" || !now || !syncedAt) return session.remaining_seconds;
  const drift = Math.max(0, Math.floor((now - syncedAt) / 1000));
  return Math.max(0, session.remaining_seconds - drift);
}
