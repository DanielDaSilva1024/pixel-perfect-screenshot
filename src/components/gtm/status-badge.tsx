import { cn } from "@/lib/utils";
import type { ComputerStatus, SessionStatus } from "@/types";

type Tone = "success" | "primary" | "warning" | "danger" | "muted";

const TONES: Record<Tone, string> = {
  success: "bg-success/12 text-success ring-success/25",
  primary: "bg-primary/15 text-primary ring-primary/30",
  warning: "bg-warning/12 text-warning ring-warning/30",
  danger: "bg-destructive/15 text-destructive ring-destructive/30",
  muted: "bg-muted text-muted-foreground ring-border",
};

export function StatusPill({
  tone,
  children,
  pulse = false,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full bg-current", pulse && "animate-pulse-soft")} />
      {children}
    </span>
  );
}

const COMPUTER: Record<ComputerStatus, { label: string; tone: Tone }> = {
  available: { label: "Disponível", tone: "success" },
  occupied: { label: "Ocupado", tone: "primary" },
  warning: { label: "A terminar", tone: "warning" },
  expired: { label: "Tempo esgotado", tone: "danger" },
  offline: { label: "Offline", tone: "muted" },
};

export function ComputerStatusBadge({
  status,
  paused,
}: {
  status: ComputerStatus;
  paused?: boolean;
}) {
  if (paused && status !== "offline") return <StatusPill tone="muted">Em pausa</StatusPill>;
  const { label, tone } = COMPUTER[status];
  return (
    <StatusPill tone={tone} pulse={status === "warning" || status === "expired"}>
      {label}
    </StatusPill>
  );
}

const SESSION: Record<SessionStatus, { label: string; tone: Tone }> = {
  active: { label: "Em curso", tone: "primary" },
  paused: { label: "Em pausa", tone: "muted" },
  expired: { label: "Tempo esgotado", tone: "danger" },
  ended: { label: "Terminada", tone: "success" },
};

export function SessionStatusBadge({
  status,
  endedEarly,
}: {
  status: SessionStatus;
  endedEarly?: boolean;
}) {
  if (status === "ended" && endedEarly)
    return <StatusPill tone="warning">Terminada antes do fim</StatusPill>;
  const { label, tone } = SESSION[status];
  return <StatusPill tone={tone}>{label}</StatusPill>;
}
