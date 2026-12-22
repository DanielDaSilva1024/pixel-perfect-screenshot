import { createFileRoute } from "@tanstack/react-router";
import { Banknote, CircleCheck, Clock, Gamepad2, Hourglass, Monitor, MonitorX } from "lucide-react";

import { errorMessage } from "@/api";
import { ComputerCard } from "@/components/gtm/computer-card";
import { MockPanel } from "@/components/gtm/mock-panel";
import { StatCard } from "@/components/gtm/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useComputers, useDailyReport, useSettings } from "@/hooks/queries";
import { AdminLayout } from "@/layouts/admin-layout";
import { formatDuration, formatKz } from "@/utils/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel — Game Time Manager" },
      {
        name: "description",
        content: "Estado dos computadores, sessões em curso e receita do dia da casa de jogos.",
      },
      { property: "og:title", content: "Painel — Game Time Manager" },
      {
        property: "og:description",
        content: "Estado dos computadores, sessões em curso e receita do dia da casa de jogos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AdminLayout title="Painel" description="Computadores, sessões em curso e receita de hoje.">
      <Dashboard />
    </AdminLayout>
  );
}

function Dashboard() {
  const computers = useComputers();
  const settings = useSettings();
  const daily = useDailyReport();

  const list = computers.data ?? [];
  const count = (...statuses: string[]) => list.filter((c) => statuses.includes(c.status)).length;
  const active = list.filter((c) => c.session && c.session.status !== "expired").length;
  const currency = settings.data?.currency ?? "Kz";
  const dash = "—";

  return (
    <>
      <section aria-label="Resumo" className="space-y-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label="Computadores"
            value={computers.data ? String(list.length) : dash}
            icon={Monitor}
          />
          <StatCard
            label="Disponíveis"
            value={computers.data ? String(count("available")) : dash}
            icon={CircleCheck}
            tone="success"
          />
          <StatCard
            label="Ocupados"
            value={computers.data ? String(count("occupied", "warning")) : dash}
            icon={Gamepad2}
            tone="primary"
          />
          <StatCard
            label="Tempo esgotado"
            value={computers.data ? String(count("expired")) : dash}
            icon={MonitorX}
            tone="danger"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Sessões ativas"
            value={computers.data ? String(active) : dash}
            icon={Hourglass}
            tone="warning"
          />
          <StatCard
            label="Recebido hoje"
            value={daily.data ? formatKz(daily.data.revenue, currency) : dash}
            icon={Banknote}
            tone="success"
          />
          <StatCard
            label="Tempo vendido hoje"
            value={daily.data ? formatDuration(daily.data.seconds_sold) : dash}
            icon={Clock}
          />
        </div>
      </section>

      <section aria-label="Computadores" className="space-y-3">
        <h2 className="text-lg font-semibold">Computadores</h2>
        {computers.isError || settings.isError ? (
          <p
            role="alert"
            className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
          >
            {errorMessage(computers.error ?? settings.error)}
          </p>
        ) : !computers.data || !settings.data ? (
          <Skeleton className="h-80 rounded-3xl" />
        ) : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Ainda não há computadores registados no servidor local.
          </p>
        ) : (
          <div className={list.length > 1 ? "grid gap-4 xl:grid-cols-2" : "max-w-4xl"}>
            {list.map((computer) => (
              <ComputerCard
                key={computer.id}
                computer={computer}
                settings={settings.data}
                syncedAt={computers.dataUpdatedAt}
              />
            ))}
          </div>
        )}
      </section>

      <MockPanel />
    </>
  );
}
