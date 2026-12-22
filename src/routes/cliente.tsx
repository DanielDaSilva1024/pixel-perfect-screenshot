import { createFileRoute } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";

import { LogoMark } from "@/components/gtm/logo";
import { SessionTimer } from "@/components/gtm/session-timer";
import { useCustomerState } from "@/hooks/queries";
import { liveRemaining, useNow } from "@/hooks/use-now";

export const Route = createFileRoute("/cliente")({
  head: () => ({
    meta: [
      { title: "Ecrã do cliente — Game Time Manager" },
      { name: "description", content: "Tempo restante da sessão de jogo e avisos para o cliente." },
      { property: "og:title", content: "Ecrã do cliente — Game Time Manager" },
      {
        property: "og:description",
        content: "Tempo restante da sessão de jogo e avisos para o cliente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomerScreen,
});

function CustomerScreen() {
  const state = useCustomerState();
  const now = useNow();
  const data = state.data;
  const session = data?.session ?? null;
  const remaining = session ? liveRemaining(session, state.dataUpdatedAt, now) : 0;
  const expired = session ? session.status === "expired" || remaining <= 0 : false;
  const paused = session?.status === "paused";
  const warning = data?.warning_minutes
    .slice()
    .sort((a, b) => a - b)
    .find((m) => remaining <= m * 60);

  return (
    <main className="dark app-backdrop flex min-h-screen flex-col bg-background text-foreground select-none">
      <header className="flex items-center justify-between gap-4 px-8 py-6">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark />
          <p className="truncate font-display text-xl font-semibold">
            {data?.center_name ?? "Game Time Manager"}
          </p>
        </div>
        <p className="shrink-0 text-sm text-muted-foreground">{data?.computer_name}</p>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        {state.isError && !data ? (
          <>
            <h1 className="text-3xl font-semibold">Sem ligação ao servidor local</h1>
            <p className="mt-3 text-muted-foreground">Contacta o administrador.</p>
          </>
        ) : !data ? (
          <p className="text-muted-foreground">A carregar…</p>
        ) : expired ? (
          <>
            <h1 className="text-gradient-primary font-display text-6xl font-bold tracking-tight sm:text-8xl">
              TEMPO ESGOTADO
            </h1>
            <p className="mt-6 max-w-xl text-xl text-muted-foreground">
              A tua sessão terminou. Contacta o administrador para continuar.
            </p>
          </>
        ) : session ? (
          <>
            <p className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase">
              {paused ? "Sessão em pausa" : "Tempo restante"}
            </p>
            <SessionTimer
              className="mt-6 w-full max-w-3xl"
              size="xl"
              remainingSeconds={remaining}
              purchasedSeconds={session.purchased_seconds}
              tone={paused ? "paused" : warning !== undefined ? "warning" : "normal"}
            />
            {warning !== undefined && !paused ? (
              <p
                role="alert"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-warning/15 px-5 py-2.5 text-lg font-semibold text-warning"
              >
                <TriangleAlert className="size-5" />
                {warning === 1 ? "Falta menos de 1 minuto" : `Faltam menos de ${warning} minutos`}
              </p>
            ) : data.welcome_message ? (
              <p className="mt-8 text-xl text-muted-foreground">{data.welcome_message}</p>
            ) : null}
          </>
        ) : (
          <>
            <h1 className="text-4xl font-semibold sm:text-5xl">Computador disponível</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Fala com o administrador para iniciar a tua sessão.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
