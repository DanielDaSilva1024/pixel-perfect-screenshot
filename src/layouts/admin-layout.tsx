import { Link } from "@tanstack/react-router";
import {
  Banknote,
  History,
  LayoutDashboard,
  LogOut,
  MonitorPlay,
  RefreshCw,
  ServerOff,
  Settings as SettingsIcon,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { IS_MOCK, errorMessage } from "@/api";
import { LogoMark } from "@/components/gtm/logo";
import { PinField } from "@/components/gtm/pin-field";
import { StatusPill } from "@/components/gtm/status-badge";
import { Button } from "@/components/ui/button";
import { useSettings, useStatus } from "@/hooks/queries";
import { useAuth } from "@/hooks/use-auth";
import { useNow } from "@/hooks/use-now";
import { formatDate, formatTime } from "@/utils/format";

const NAV = [
  { to: "/", label: "Painel", icon: LayoutDashboard },
  { to: "/precos", label: "Preços e pagamentos", icon: Banknote },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/configuracoes", label: "Configurações", icon: SettingsIcon },
] as const;

const navClass =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
const navActive = "bg-sidebar-accent text-sidebar-accent-foreground";

/** Estrutura das páginas de administração: verifica o servidor local e o PIN antes de mostrar o conteúdo. */
export function AdminLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const auth = useAuth();
  const status = useStatus();

  if (!auth.ready || status.isPending) {
    return (
      <Centered>
        <LogoMark className="size-12 animate-pulse-soft" />
        <p className="mt-4 text-sm text-muted-foreground">A ligar ao servidor local…</p>
      </Centered>
    );
  }

  if (status.isError) {
    return (
      <Centered>
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <ServerOff className="size-7" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Servidor local indisponível</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {errorMessage(status.error)} Nenhuma operação é registada enquanto a ligação não for
          restabelecida.
        </p>
        <Button className="mt-6" onClick={() => status.refetch()} disabled={status.isFetching}>
          <RefreshCw className={status.isFetching ? "animate-spin" : ""} /> Tentar novamente
        </Button>
        {IS_MOCK ? <MockReconnect onDone={() => status.refetch()} /> : null}
      </Centered>
    );
  }

  if (!auth.isAuthenticated) return <LoginScreen centerName={status.data.center_name} />;

  return (
    <Shell
      title={title}
      description={description}
      agentOnline={status.data.agent === "online"}
      databaseOk={status.data.database === "ok"}
    >
      {children}
    </Shell>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="app-backdrop flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {children}
    </main>
  );
}

function MockReconnect({ onDone }: { onDone: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="mt-3"
      onClick={async () => {
        const { mockControls } = await import("@/api/mock");
        mockControls.setBackendDown(false);
        onDone();
      }}
    >
      Ligar servidor simulado
    </Button>
  );
}

function LoginScreen({ centerName }: { centerName: string }) {
  const auth = useAuth();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!pin) return;
    setPending(true);
    setError(null);
    try {
      await auth.login(pin);
    } catch (e) {
      setError(errorMessage(e));
      setPin("");
    } finally {
      setPending(false);
    }
  };

  return (
    <Centered>
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-3xl border bg-card p-7 text-left shadow-panel"
      >
        <div className="flex items-center gap-3">
          <LogoMark />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold">Game Time Manager</p>
            <p className="truncate text-xs text-muted-foreground">{centerName}</p>
          </div>
        </div>
        <h1 className="mt-6 text-xl font-semibold">Entrar como administrador</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Introduz o PIN para gerir sessões e pagamentos.
        </p>
        <div className="mt-5">
          <PinField id="login-pin" value={pin} onChange={setPin} autoFocus />
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          className="mt-5 w-full bg-gradient-primary"
          size="lg"
          disabled={!pin || pending}
        >
          {pending ? "A verificar…" : "Entrar"}
        </Button>
        {IS_MOCK ? (
          <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
            Modo de demonstração: o PIN de teste é 1234.
          </p>
        ) : null}
      </form>
    </Centered>
  );
}

function Shell({
  title,
  description,
  agentOnline,
  databaseOk,
  children,
}: {
  title: string;
  description: string;
  agentOnline: boolean;
  databaseOk: boolean;
  children: ReactNode;
}) {
  const auth = useAuth();
  const settings = useSettings();
  const now = useNow(15000);
  const theme = settings.data?.theme;

  useEffect(() => {
    if (!theme) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("gtm.theme", theme);
  }, [theme]);

  return (
    <div className="app-backdrop min-h-screen lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="border-b bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <LogoMark />
          <div className="min-w-0">
            <p className="truncate font-display font-semibold">Game Time Manager</p>
            <p className="truncate text-xs text-muted-foreground">
              {settings.data?.center_name ?? " "}
            </p>
          </div>
        </div>
        <nav
          aria-label="Navegação principal"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible"
        >
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`${navClass} shrink-0`}
              activeProps={{ className: navActive }}
              activeOptions={{ exact: true, includeSearch: false }}
            >
              <item.icon className="size-4 shrink-0" />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          ))}
          <Link to="/cliente" target="_blank" className={`${navClass} shrink-0`}>
            <MonitorPlay className="size-4 shrink-0" />
            <span className="whitespace-nowrap">Ecrã do cliente</span>
          </Link>
        </nav>
        <div className="hidden space-y-2 border-t p-4 lg:block">
          <div className="flex flex-wrap gap-1.5">
            <StatusPill tone="success">Servidor</StatusPill>
            <StatusPill tone={agentOnline ? "success" : "danger"}>Agente</StatusPill>
            <StatusPill tone={databaseOk ? "success" : "danger"}>Dados</StatusPill>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground"
            onClick={() => auth.logout()}
          >
            <LogOut /> Sair do painel
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {IS_MOCK ? (
          <div className="bg-warning/15 px-5 py-2 text-center text-xs font-medium text-warning">
            Modo de demonstração — os dados são simulados e não vêm do servidor local.
          </div>
        ) : null}
        {!agentOnline ? (
          <div
            role="alert"
            className="flex items-center justify-center gap-2 bg-destructive/15 px-5 py-2 text-xs font-medium text-destructive"
          >
            <TriangleAlert className="size-3.5 shrink-0" />
            Agente Windows indisponível: o bloqueio do computador não está ativo.
          </div>
        ) : null}
        {!databaseOk ? (
          <div
            role="alert"
            className="bg-destructive/15 px-5 py-2 text-center text-xs font-medium text-destructive"
          >
            Erro na base de dados local: as operações podem não ficar guardadas.
          </div>
        ) : null}
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 px-5 pt-6 sm:px-8 sm:pt-8">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold sm:text-3xl">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-right text-sm text-muted-foreground sm:block">
              {now ? (
                <>
                  <span className="timer-digits block text-base font-semibold text-foreground">
                    {formatTime(now)}
                  </span>
                  {formatDate(now)}
                </>
              ) : null}
            </p>
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-label="Terminar sessão de administrador"
              onClick={() => auth.logout()}
            >
              <LogOut />
            </Button>
          </div>
        </header>
        <main className="space-y-6 px-5 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
