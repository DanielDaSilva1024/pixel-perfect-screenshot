export type Period = "hoje" | "semana" | "mes" | "intervalo";

export const PERIODS: { value: Period; label: string }[] = [
  { value: "hoje", label: "Hoje" },
  { value: "semana", label: "Esta semana" },
  { value: "mes", label: "Este mês" },
  { value: "intervalo", label: "Intervalo" },
];

export function isPeriod(value: unknown): value is Period {
  return value === "hoje" || value === "semana" || value === "mes" || value === "intervalo";
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "2026-12-22" -> Date local; undefined se inválido. */
export function parseDay(value: string | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) return undefined;
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function toDayString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Intervalo [from, to) em ISO para o período escolhido. A semana começa à segunda-feira. */
export function rangeFor(
  period: Period,
  now: Date,
  custom?: { from?: string | undefined; to?: string | undefined },
): { from?: string; to?: string } {
  const today = startOfDay(now);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (period === "hoje") return { from: today.toISOString(), to: tomorrow.toISOString() };
  if (period === "semana") {
    const offset = (today.getDay() + 6) % 7;
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    return { from: monday.toISOString(), to: tomorrow.toISOString() };
  }
  if (period === "mes") {
    return {
      from: new Date(today.getFullYear(), today.getMonth(), 1).toISOString(),
      to: tomorrow.toISOString(),
    };
  }
  const from = parseDay(custom?.from);
  const to = parseDay(custom?.to);
  const range: { from?: string; to?: string } = {};
  if (from) range.from = from.toISOString();
  if (to) range.to = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1).toISOString();
  return range;
}

export interface PeriodSearch {
  periodo?: Period;
  de?: string;
  ate?: string;
  q?: string;
}

/** Lê e limpa os filtros guardados no endereço da página. */
export function parsePeriodSearch(search: Record<string, unknown>): PeriodSearch {
  const result: PeriodSearch = {};
  const periodo = search["periodo"];
  if (isPeriod(periodo) && periodo !== "hoje") result.periodo = periodo;
  const de = search["de"];
  if (typeof de === "string" && parseDay(de)) result.de = de;
  const ate = search["ate"];
  if (typeof ate === "string" && parseDay(ate)) result.ate = ate;
  const q = search["q"];
  if (typeof q === "string" && q.trim()) result.q = q.slice(0, 80);
  else if (typeof q === "number") result.q = String(q);
  return result;
}

export function mergePeriodSearch(prev: PeriodSearch, patch: PeriodSearch): PeriodSearch {
  return parsePeriodSearch({ ...prev, ...patch });
}
