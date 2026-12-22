import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo } from "react";

import { errorMessage } from "@/api";
import { PeriodFilter } from "@/components/gtm/period-filter";
import { StatCard } from "@/components/gtm/stat-card";
import { SessionStatusBadge } from "@/components/gtm/status-badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useHistory } from "@/hooks/queries";
import { AdminLayout } from "@/layouts/admin-layout";
import { formatDate, formatDuration, formatKz, formatTime } from "@/utils/format";
import { mergePeriodSearch, parsePeriodSearch, rangeFor, type PeriodSearch } from "@/utils/periods";
import { Banknote, Clock, ListChecks } from "lucide-react";

export const Route = createFileRoute("/historico")({
  validateSearch: (search: Record<string, unknown>): PeriodSearch => parsePeriodSearch(search),
  head: () => ({
    meta: [
      { title: "Histórico de sessões — Game Time Manager" },
      {
        name: "description",
        content:
          "Consulta as sessões por dia, semana, mês ou intervalo, com duração, valor recebido e estado.",
      },
      { property: "og:title", content: "Histórico de sessões — Game Time Manager" },
      {
        property: "og:description",
        content:
          "Consulta as sessões por dia, semana, mês ou intervalo, com duração, valor recebido e estado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  return (
    <AdminLayout
      title="Histórico"
      description="Todas as sessões registadas, com filtros por período."
    >
      <HistoryContent />
    </AdminLayout>
  );
}

function HistoryContent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const period = search.periodo ?? "hoje";
  const update = (patch: PeriodSearch) =>
    navigate({ to: ".", search: (prev) => mergePeriodSearch(prev, patch), replace: true });

  const query = useMemo(() => {
    const range = rangeFor(period, new Date(), { from: search.de, to: search.ate });
    return search.q ? { ...range, q: search.q } : range;
  }, [period, search.de, search.ate, search.q]);
  const history = useHistory(query);
  const rows = history.data ?? [];
  const revenue = rows.reduce((sum, s) => sum + s.amount_paid, 0);
  const sold = rows.reduce((sum, s) => sum + s.purchased_seconds, 0);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PeriodFilter
          period={period}
          from={search.de ?? ""}
          to={search.ate ?? ""}
          onChange={update}
        />
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Pesquisar"
            placeholder="Pesquisar computador ou valor"
            className="pl-9"
            value={search.q ?? ""}
            onChange={(e) => update({ q: e.target.value })}
          />
        </div>
      </div>

      <section aria-label="Resumo do período" className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Sessões" value={String(rows.length)} icon={ListChecks} tone="primary" />
        <StatCard label="Valor recebido" value={formatKz(revenue)} icon={Banknote} tone="success" />
        <StatCard label="Tempo vendido" value={formatDuration(sold)} icon={Clock} />
      </section>

      {history.isError ? (
        <p
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
        >
          {errorMessage(history.error)}
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-panel">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Computador</TableHead>
                <TableHead>Início</TableHead>
                <TableHead>Fim</TableHead>
                <TableHead>Comprado</TableHead>
                <TableHead>Utilizado</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="whitespace-nowrap">{formatDate(s.started_at)}</TableCell>
                  <TableCell className="whitespace-nowrap">{s.computer_name}</TableCell>
                  <TableCell>{formatTime(s.started_at)}</TableCell>
                  <TableCell>{s.ended_at ? formatTime(s.ended_at) : "—"}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDuration(s.purchased_seconds)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDuration(s.elapsed_seconds)}
                  </TableCell>
                  <TableCell className="text-right font-medium whitespace-nowrap">
                    {formatKz(s.amount_paid)}
                  </TableCell>
                  <TableCell>
                    <SessionStatusBadge
                      status={s.status}
                      endedEarly={s.elapsed_seconds < s.purchased_seconds - 30}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                    {history.isPending ? "A carregar…" : "Sem sessões neste período."}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
