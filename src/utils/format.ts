const pad = (n: number) => String(n).padStart(2, "0");

/** 1500 -> "1 500 Kz" */
export function formatKz(value: number, currency = "Kz"): string {
  const rounded = Math.round(value);
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${rounded < 0 ? "-" : ""}${digits} ${currency}`;
}

/** 5399 -> "01:29:59" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function splitClock(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const s = Math.max(0, Math.floor(totalSeconds));
  return {
    hours: pad(Math.floor(s / 3600)),
    minutes: pad(Math.floor((s % 3600) / 60)),
    seconds: pad(s % 60),
  };
}

/** 5400 -> "1 h 30 min" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** DD/MM/YYYY */
export function formatDate(value: string | number | Date): string {
  const d = new Date(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** HH:mm (24 horas) */
export function formatTime(value: string | number | Date): string {
  const d = new Date(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDateTime(value: string | number | Date): string {
  return `${formatDate(value)} ${formatTime(value)}`;
}
