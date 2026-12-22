import { cn } from "@/lib/utils";
import { splitClock } from "@/utils/format";

type Tone = "normal" | "warning" | "expired" | "paused";

const TEXT: Record<Tone, string> = {
  normal: "text-foreground",
  warning: "text-warning",
  expired: "text-destructive",
  paused: "text-muted-foreground",
};

const BAR: Record<Tone, string> = {
  normal: "bg-gradient-primary",
  warning: "bg-warning",
  expired: "bg-destructive",
  paused: "bg-muted-foreground",
};

/** Temporizador HH:MM:SS com barra de progresso do tempo comprado. */
export function SessionTimer({
  remainingSeconds,
  purchasedSeconds,
  tone = "normal",
  size = "md",
  className,
}: {
  remainingSeconds: number;
  purchasedSeconds: number;
  tone?: Tone;
  size?: "md" | "xl";
  className?: string;
}) {
  const { hours, minutes, seconds } = splitClock(remainingSeconds);
  const percent =
    purchasedSeconds > 0
      ? Math.min(100, Math.max(0, (remainingSeconds / purchasedSeconds) * 100))
      : 0;
  const digit = size === "xl" ? "text-7xl sm:text-9xl" : "text-5xl sm:text-6xl";
  const parts: [string, string][] = [
    [hours, "horas"],
    [minutes, "minutos"],
    [seconds, "segundos"],
  ];
  return (
    <div className={className}>
      <div
        role="timer"
        aria-label={`Tempo restante ${hours}:${minutes}:${seconds}`}
        className={cn("flex items-start justify-center gap-2 sm:gap-3", TEXT[tone])}
      >
        {parts.map(([value, label], i) => (
          <div key={label} className="flex items-start gap-2 sm:gap-3">
            {i > 0 ? (
              <span className={cn("timer-digits font-medium opacity-40", digit)}>:</span>
            ) : null}
            <div className="text-center">
              <div className={cn("timer-digits font-semibold leading-none", digit)}>{value}</div>
              <div className="mt-2 text-[0.65rem] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div
        className="mt-5 h-2 overflow-hidden rounded-full bg-secondary"
        role="progressbar"
        aria-label="Tempo restante da sessão"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-1000 ease-linear",
            BAR[tone],
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
