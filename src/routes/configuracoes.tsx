import { createFileRoute } from "@tanstack/react-router";
import { Database, MonitorCog, Server, Wifi } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { API_MODE, IS_MOCK, errorMessage } from "@/api";
import { DEFAULT_API_BASE_URL, getApiBaseUrl, setApiBaseUrl } from "@/api/config";
import { MockPanel } from "@/components/gtm/mock-panel";
import { StatusPill } from "@/components/gtm/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useSettings, useStatus, useUpdateSettings } from "@/hooks/queries";
import { AdminLayout } from "@/layouts/admin-layout";
import type { Settings, ThemeName } from "@/types";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Game Time Manager" },
      {
        name: "description",
        content:
          "Nome da casa de jogos, preço por hora, avisos, tema e estado das ligações locais.",
      },
      { property: "og:title", content: "Configurações — Game Time Manager" },
      {
        property: "og:description",
        content:
          "Nome da casa de jogos, preço por hora, avisos, tema e estado das ligações locais.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <AdminLayout
      title="Configurações"
      description="Dados da casa de jogos, avisos e estado do sistema."
    >
      <SettingsContent />
    </AdminLayout>
  );
}

function SettingsContent() {
  const settings = useSettings();
  return (
    <>
      <ConnectionStatus />
      {settings.isError ? (
        <p
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
        >
          {errorMessage(settings.error)}
        </p>
      ) : settings.data ? (
        <SettingsForm initial={settings.data} />
      ) : (
        <Skeleton className="h-96 rounded-2xl" />
      )}
      {IS_MOCK ? <MockPanel /> : <BackendAddress />}
    </>
  );
}

function ConnectionStatus() {
  const status = useStatus();
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    const read = () => setOnline(window.navigator.onLine);
    read();
    window.addEventListener("online", read);
    window.addEventListener("offline", read);
    return () => {
      window.removeEventListener("online", read);
      window.removeEventListener("offline", read);
    };
  }, []);
  const s = status.data;
  const items = [
    { icon: Server, label: "Servidor local", ok: Boolean(s), text: s ? "Ligado" : "Sem ligação" },
    {
      icon: MonitorCog,
      label: "Agente Windows",
      ok: s?.agent === "online",
      text: s?.agent === "online" ? "Ligado" : "Indisponível",
    },
    {
      icon: Database,
      label: "Base de dados",
      ok: s?.database === "ok",
      text: s?.database === "ok" ? "Sem erros" : "Com erros",
    },
  ];
  return (
    <section aria-label="Estado do sistema" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border bg-card p-4 shadow-panel">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <item.icon className="size-4" /> {item.label}
          </div>
          <div className="mt-3">
            <StatusPill tone={item.ok ? "success" : "danger"}>{item.text}</StatusPill>
          </div>
        </div>
      ))}
      <div className="rounded-2xl border bg-card p-4 shadow-panel">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Wifi className="size-4" /> Internet
        </div>
        <div className="mt-3">
          {online === null ? null : online ? (
            <StatusPill tone="muted">Disponível (não é necessária)</StatusPill>
          ) : (
            <StatusPill tone="primary">A funcionar offline</StatusPill>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground sm:col-span-2 xl:col-span-4">
        Versão do servidor: {s?.version ?? "—"} · Modo da interface:{" "}
        {API_MODE === "mock" ? "demonstração (dados simulados)" : "produção"}
      </p>
    </section>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const update = useUpdateSettings();
  const [form, setForm] = useState(initial);
  const [price, setPrice] = useState(String(initial.hourly_price));
  const [warnings, setWarnings] = useState(initial.warning_minutes.join(", "));
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const minutes = [
      ...new Set(
        warnings
          .split(/[,;\s]+/)
          .map(Number)
          .filter((n) => Number.isInteger(n) && n > 0),
      ),
    ].sort((a, b) => b - a);
    if (minutes.length === 0) {
      toast.error("Indica pelo menos um aviso em minutos, por exemplo: 10, 5, 1.");
      return;
    }
    update.mutate(
      { ...form, hourly_price: Number(price), warning_minutes: minutes },
      {
        onSuccess: (saved) => {
          setWarnings(saved.warning_minutes.join(", "));
          toast.success("Configurações guardadas");
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  };

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
      <fieldset className="space-y-4 rounded-2xl border bg-card p-5 shadow-panel">
        <legend className="sr-only">Casa de jogos</legend>
        <h2 className="font-semibold">Casa de jogos</h2>
        <Field id="center" label="Nome da casa de jogos">
          <Input
            id="center"
            value={form.center_name}
            onChange={(e) => set("center_name", e.target.value)}
            maxLength={60}
          />
        </Field>
        <Field id="computer" label="Identificação do computador">
          <Input
            id="computer"
            value={form.computer_name}
            onChange={(e) => set("computer_name", e.target.value)}
            maxLength={30}
          />
        </Field>
        <Field id="welcome" label="Mensagem de boas-vindas (ecrã do cliente)">
          <Input
            id="welcome"
            value={form.welcome_message}
            onChange={(e) => set("welcome_message", e.target.value)}
            maxLength={120}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-4 rounded-2xl border bg-card p-5 shadow-panel">
        <legend className="sr-only">Preço e avisos</legend>
        <h2 className="font-semibold">Preço e avisos</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field id="currency" label="Moeda">
            <Input
              id="currency"
              value={form.currency}
              onChange={(e) => set("currency", e.target.value)}
              maxLength={5}
            />
          </Field>
          <Field id="hourly" label="Preço por hora">
            <Input
              id="hourly"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
        </div>
        <Field id="warnings" label="Avisos antes do fim (minutos)">
          <Input
            id="warnings"
            value={warnings}
            onChange={(e) => setWarnings(e.target.value)}
            placeholder="10, 5, 1"
          />
        </Field>
        <Field id="theme" label="Tema">
          <Select
            value={form.theme}
            onValueChange={(v) =>
              set("theme", (v === "light" ? "light" : "dark") satisfies ThemeName)
            }
          >
            <SelectTrigger id="theme">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dark">Escuro</SelectItem>
              <SelectItem value="light">Claro</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl bg-secondary/60 p-3">
          <Label htmlFor="confirm-pin" className="leading-snug font-normal">
            <span className="font-medium">Pedir o PIN em ações sensíveis</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Terminar, prolongar ou reduzir uma sessão exige o PIN de administrador.
            </span>
          </Label>
          <Switch
            id="confirm-pin"
            checked={form.confirm_pin_sensitive}
            onCheckedChange={(v) => set("confirm_pin_sensitive", v)}
          />
        </div>
      </fieldset>

      <div className="lg:col-span-2">
        <Button type="submit" size="lg" disabled={update.isPending}>
          {update.isPending ? "A guardar…" : "Guardar configurações"}
        </Button>
      </div>
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function BackendAddress() {
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(getApiBaseUrl()), []);
  return (
    <form
      className="rounded-2xl border bg-card p-5 shadow-panel"
      onSubmit={(e) => {
        e.preventDefault();
        setApiBaseUrl(url);
        window.location.reload();
      }}
    >
      <h2 className="font-semibold">Endereço do servidor local</h2>
      <p className="mt-1 text-sm text-muted-foreground">Por omissão: {DEFAULT_API_BASE_URL}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Input
          aria-label="Endereço do servidor local"
          className="max-w-sm"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <Button type="submit" variant="secondary">
          Guardar e reiniciar
        </Button>
      </div>
    </form>
  );
}
