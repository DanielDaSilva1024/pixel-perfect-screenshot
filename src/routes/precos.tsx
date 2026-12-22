import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/api";
import { PeriodFilter } from "@/components/gtm/period-filter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDailyReport, usePayments, useSettings, useUpdateSettings } from "@/hooks/queries";
import { AdminLayout } from "@/layouts/admin-layout";
import type { Payment } from "@/types";
import { formatDateTime, formatDuration, formatKz } from "@/utils/format";
import { mergePeriodSearch, parsePeriodSearch, rangeFor, type PeriodSearch } from "@/utils/periods";
import { costForMinutes, secondsForPayment } from "@/utils/pricing";

export const Route = createFileRoute("/precos")({
  validateSearch: (search: Record<string, unknown>): PeriodSearch => parsePeriodSearch(search),
  head: () => ({
    meta: [
      { title: "Preços e pagamentos — Game Time Manager" },
      {
        name: "description",
        content:
          "Define o preço por hora em Kz, calcula sessões por pagamento e consulta os pagamentos recebidos.",
      },
      { property: "og:title", content: "Preços e pagamentos — Game Time Manager" },
      {
        property: "og:description",
        content:
          "Define o preço por hora em Kz, calcula sessões por pagamento e consulta os pagamentos recebidos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <AdminLayout
      title="Preços e pagamentos"
      description="Preço por hora, cálculo de sessões e pagamentos recebidos."
    >
      <PricingContent />
    </AdminLayout>
  );
}

const REFERENCE_MINUTES = [15, 30, 60, 120, 180];

function PricingContent() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const settings = useSettings();
  const daily = useDailyReport();
  const update = useUpdateSettings();
  const period = search.periodo ?? "hoje";
  const range = useMemo(
    () => rangeFor(period, new Date(), { from: search.de, to: search.ate }),
    [period, search.de, search.ate],
  );
  const payments = usePayments(range);
  const [price, setPrice] = useState("");
  const [calc, setCalc] = useState("250");
  const [receipt, setReceipt] = useState<Payment | null>(null);

  const saved = settings.data?.hourly_price;
  useEffect(() => {
    if (saved !== undefined) setPrice(String(saved));
  }, [saved]);

  const hourly = saved ?? 0;
  const currency = settings.data?.currency ?? "Kz";
  const rows = payments.data ?? [];
  const total = rows.reduce((sum, p) => sum + p.amount, 0);

  const save = (event: FormEvent) => {
    event.preventDefault();
    update.mutate(
      { hourly_price: Number(price) },
      {
        onSuccess: () => toast.success("Preço por hora atualizado"),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={save} className="rounded-2xl border bg-card p-5 shadow-panel">
          <h2 className="font-semibold">Preço por hora</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Aplica-se às sessões novas e ao tempo adicionado.
          </p>
          <div className="mt-4 space-y-2">
            <Label htmlFor="price">Preço por hora ({currency})</Label>
            <Input
              id="price"
              inputMode="numeric"
              className="h-11 text-lg"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <Button
            type="submit"
            className="mt-4"
            disabled={update.isPending || !price || Number(price) === saved}
          >
            {update.isPending ? "A guardar…" : "Guardar preço"}
          </Button>
        </form>

        <div className="rounded-2xl border bg-card p-5 shadow-panel">
          <h2 className="font-semibold">Calculadora</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quanto tempo dá um pagamento?</p>
          <div className="mt-4 space-y-2">
            <Label htmlFor="calc">Valor recebido ({currency})</Label>
            <Input
              id="calc"
              inputMode="numeric"
              className="h-11 text-lg"
              value={calc}
              onChange={(e) => setCalc(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Tempo de jogo</p>
          <p className="font-display text-2xl font-semibold" data-testid="calc-result">
            {Number(calc) > 0 && hourly > 0
              ? formatDuration(secondsForPayment(Number(calc), hourly))
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-panel">
          <h2 className="font-semibold">Tabela de referência</h2>
          <dl className="mt-3 divide-y">
            {REFERENCE_MINUTES.map((m) => (
              <div key={m} className="flex items-center justify-between py-2 text-sm">
                <dt className="text-muted-foreground">{formatDuration(m * 60)}</dt>
                <dd className="font-medium">
                  {hourly > 0 ? formatKz(costForMinutes(m, hourly), currency) : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">
            Recebido hoje:{" "}
            <span className="font-semibold">
              {daily.data ? formatKz(daily.data.revenue, currency) : "—"}
            </span>
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Pagamentos</h2>
          <PeriodFilter
            period={period}
            from={search.de ?? ""}
            to={search.ate ?? ""}
            onChange={(patch) =>
              navigate({ to: ".", search: (prev) => mergePeriodSearch(prev, patch), replace: true })
            }
          />
        </div>
        {payments.isError ? (
          <p
            role="alert"
            className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive"
          >
            {errorMessage(payments.error)}
          </p>
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card shadow-panel">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data e hora</TableHead>
                  <TableHead>Computador</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Tempo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDateTime(p.created_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{p.computer_name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {p.kind === "start" ? "Nova sessão" : "Tempo adicional"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDuration(p.seconds)}</TableCell>
                    <TableCell className="text-right font-medium whitespace-nowrap">
                      {formatKz(p.amount, currency)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Ver resumo da transação"
                        onClick={() => setReceipt(p)}
                      >
                        <Receipt />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      {payments.isPending ? "A carregar…" : "Sem pagamentos neste período."}
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="font-medium">
                      Total do período
                    </TableCell>
                    <TableCell className="text-right font-semibold whitespace-nowrap">
                      {formatKz(total, currency)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <Dialog open={receipt !== null} onOpenChange={(o) => (o ? null : setReceipt(null))}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Resumo da transação</DialogTitle>
            <DialogDescription>{settings.data?.center_name}</DialogDescription>
          </DialogHeader>
          {receipt ? (
            <dl className="divide-y text-sm">
              {[
                ["Data e hora", formatDateTime(receipt.created_at)],
                ["Computador", receipt.computer_name],
                ["Tipo", receipt.kind === "start" ? "Nova sessão" : "Tempo adicional"],
                ["Tempo de jogo", formatDuration(receipt.seconds)],
                ["Valor recebido", formatKz(receipt.amount, currency)],
                ["Referência", receipt.id],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
