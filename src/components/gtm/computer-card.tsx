import {
  Banknote,
  CalendarClock,
  Clock,
  Minus,
  Monitor,
  Pause,
  Play,
  Plus,
  Square,
  Unlock,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/api";
import { Button } from "@/components/ui/button";
import {
  useEndSession,
  useExtendSession,
  usePauseSession,
  useReduceSession,
  useResumeSession,
  useStartSession,
} from "@/hooks/queries";
import { liveRemaining, useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";
import type { Computer, Settings } from "@/types";
import { formatDuration, formatKz, formatTime } from "@/utils/format";

import { EndSessionDialog, ReduceTimeDialog } from "./session-action-dialogs";
import { SessionTimer } from "./session-timer";
import { ComputerStatusBadge } from "./status-badge";
import { TimePurchaseDialog } from "./time-purchase-dialog";

type DialogName = "start" | "extend" | "reduce" | "end" | null;

const FRAME: Record<Computer["status"], string> = {
  available: "border-border",
  occupied: "border-primary/40",
  warning: "border-warning/50",
  expired: "border-destructive/60",
  offline: "border-border opacity-80",
};

export function ComputerCard({
  computer,
  settings,
  syncedAt,
}: {
  computer: Computer;
  settings: Settings;
  /** Momento da última resposta do backend (ms). */
  syncedAt: number;
}) {
  const now = useNow();
  const [dialog, setDialog] = useState<DialogName>(null);
  const start = useStartSession();
  const extend = useExtendSession();
  const reduce = useReduceSession();
  const end = useEndSession();
  const pause = usePauseSession();
  const resume = useResumeSession();

  const session = computer.session;
  const remaining = session ? liveRemaining(session, syncedAt, now) : 0;
  const expired = session ? session.status === "expired" || remaining <= 0 : false;
  const paused = session?.status === "paused";
  const warnAt = Math.max(0, ...settings.warning_minutes) * 60;
  const tone = expired ? "expired" : paused ? "paused" : remaining <= warnAt ? "warning" : "normal";
  const requirePin = settings.confirm_pin_sensitive;

  // Avisos ao administrador quando a sessão atinge cada intervalo configurado.
  const previous = useRef<{ id: string; remaining: number } | null>(null);
  const sessionId = session?.id;
  useEffect(() => {
    if (!sessionId) {
      previous.current = null;
      return;
    }
    const prev = previous.current;
    if (prev && prev.id === sessionId) {
      for (const minutes of settings.warning_minutes) {
        const mark = minutes * 60;
        if (prev.remaining > mark && remaining <= mark && remaining > 0) {
          toast.warning(
            `${computer.name}: ${minutes === 1 ? "falta 1 minuto" : `faltam ${minutes} minutos`}`,
          );
        }
      }
      if (prev.remaining > 0 && remaining <= 0) toast.error(`${computer.name}: tempo esgotado`);
    }
    previous.current = { id: sessionId, remaining };
  }, [sessionId, remaining, settings.warning_minutes, computer.name]);

  const open = (name: DialogName) => {
    start.reset();
    extend.reset();
    reduce.reset();
    end.reset();
    setDialog(name);
  };
  const close = () => setDialog(null);
  const onToggleError = (error: unknown) => toast.error(errorMessage(error));

  return (
    <article
      className={cn(
        "rounded-3xl border bg-card p-5 shadow-panel transition-colors sm:p-7",
        FRAME[computer.status],
      )}
      aria-label={computer.name}
    >
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
            <Monitor className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold">{computer.name}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {computer.agent_online ? "Agente Windows ligado" : "Agente Windows desligado"}
            </p>
          </div>
        </div>
        <ComputerStatusBadge
          status={expired && session ? "expired" : computer.status}
          paused={paused}
        />
      </header>

      {session ? (
        <>
          <SessionTimer
            className="mt-7"
            remainingSeconds={remaining}
            purchasedSeconds={session.purchased_seconds}
            tone={tone}
          />
          {expired ? (
            <p className="mt-4 rounded-xl bg-destructive/15 px-4 py-3 text-center text-sm font-medium text-destructive">
              Tempo esgotado. Adiciona tempo para continuar ou liberta o computador.
            </p>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Fact icon={Clock} label="Início" value={formatTime(session.started_at)} />
            <Fact
              icon={CalendarClock}
              label="Fim previsto"
              value={
                expired
                  ? "Terminou"
                  : paused || !now
                    ? "Em pausa"
                    : formatTime(now + remaining * 1000)
              }
            />
            <Fact
              icon={Banknote}
              label="Pagamento"
              value={formatKz(session.amount_paid, settings.currency)}
            />
            <Fact
              icon={Clock}
              label="Tempo comprado"
              value={formatDuration(session.purchased_seconds)}
            />
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            {!expired && !paused ? (
              <Button
                variant="secondary"
                disabled={pause.isPending}
                onClick={() => pause.mutate({ session_id: session.id }, { onError: onToggleError })}
              >
                <Pause /> Pausar
              </Button>
            ) : null}
            {paused ? (
              <Button
                disabled={resume.isPending}
                onClick={() =>
                  resume.mutate({ session_id: session.id }, { onError: onToggleError })
                }
              >
                <Play /> Retomar
              </Button>
            ) : null}
            <Button variant={expired ? "default" : "secondary"} onClick={() => open("extend")}>
              <Plus /> Adicionar tempo
            </Button>
            {!expired ? (
              <Button variant="secondary" onClick={() => open("reduce")}>
                <Minus /> Remover tempo
              </Button>
            ) : null}
            <Button
              variant={expired ? "secondary" : "ghost"}
              className={expired ? "" : "text-destructive hover:text-destructive"}
              onClick={() => open("end")}
            >
              {expired ? <Unlock /> : <Square />}
              {expired ? "Libertar computador" : "Terminar sessão"}
            </Button>
          </div>
        </>
      ) : computer.status === "offline" ? (
        <div className="mt-7 rounded-2xl border border-dashed p-8 text-center">
          <p className="font-medium">Computador offline</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            O Agente Windows não responde. Não é possível iniciar sessões até voltar a estar ligado.
          </p>
        </div>
      ) : (
        <div className="mt-7 rounded-2xl border border-dashed p-8 text-center">
          <p className="font-display text-2xl font-semibold">Pronto para jogar</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Sem sessão em curso. Preço atual: {formatKz(settings.hourly_price, settings.currency)}{" "}
            por hora.
          </p>
          <Button
            size="lg"
            className="mt-5 bg-gradient-primary shadow-glow"
            onClick={() => open("start")}
          >
            <Play /> Iniciar sessão
          </Button>
        </div>
      )}

      <TimePurchaseDialog
        open={dialog === "start"}
        onOpenChange={(o) => (o ? open("start") : close())}
        title={`Iniciar sessão — ${computer.name}`}
        description="Indica o valor recebido ou a duração da sessão."
        submitLabel="Iniciar sessão"
        hourlyPrice={settings.hourly_price}
        requirePin={false}
        pending={start.isPending}
        error={start.error ? errorMessage(start.error) : null}
        onSubmit={(input) =>
          start.mutate(
            { ...input, computer_id: computer.id },
            {
              onSuccess: (s) => {
                close();
                toast.success(`Sessão iniciada: ${formatDuration(s.purchased_seconds)}`);
              },
            },
          )
        }
      />
      {session ? (
        <>
          <TimePurchaseDialog
            open={dialog === "extend"}
            onOpenChange={(o) => (o ? open("extend") : close())}
            title={`Adicionar tempo — ${computer.name}`}
            description="O tempo é somado ao que resta da sessão."
            submitLabel="Adicionar tempo"
            hourlyPrice={settings.hourly_price}
            requirePin={requirePin}
            pending={extend.isPending}
            error={extend.error ? errorMessage(extend.error) : null}
            onSubmit={(input) =>
              extend.mutate(
                { ...input, session_id: session.id },
                {
                  onSuccess: () => {
                    close();
                    toast.success("Tempo adicionado");
                  },
                },
              )
            }
          />
          <ReduceTimeDialog
            open={dialog === "reduce"}
            onOpenChange={(o) => (o ? open("reduce") : close())}
            requirePin={requirePin}
            pending={reduce.isPending}
            error={reduce.error ? errorMessage(reduce.error) : null}
            onSubmit={(input) =>
              reduce.mutate(
                { ...input, session_id: session.id },
                {
                  onSuccess: () => {
                    close();
                    toast.success("Tempo removido");
                  },
                },
              )
            }
          />
          <EndSessionDialog
            open={dialog === "end"}
            onOpenChange={(o) => (o ? open("end") : close())}
            expired={expired}
            computerName={computer.name}
            requirePin={requirePin}
            pending={end.isPending}
            error={end.error ? errorMessage(end.error) : null}
            onSubmit={(input) =>
              end.mutate(
                { ...input, session_id: session.id },
                {
                  onSuccess: () => {
                    close();
                    toast.success(expired ? "Computador libertado" : "Sessão terminada");
                  },
                },
              )
            }
          />
        </>
      ) : null}
    </article>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-0.5 truncate font-semibold">{value}</dd>
    </div>
  );
}
