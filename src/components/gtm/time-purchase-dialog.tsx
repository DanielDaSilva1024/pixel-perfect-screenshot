import { Banknote, Clock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SessionMode, TimePurchaseInput } from "@/types";
import { formatDuration, formatKz } from "@/utils/format";
import { costForMinutes, secondsForPayment } from "@/utils/pricing";

import { PinField } from "./pin-field";

const AMOUNTS = [250, 500, 1000, 2000];
const MINUTES = [15, 30, 60, 120];

export interface TimePurchaseSubmit extends TimePurchaseInput {
  admin_pin?: string;
}

/** Diálogo para iniciar uma sessão ou adicionar tempo, por pagamento ou por duração. */
export function TimePurchaseDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  hourlyPrice,
  requirePin,
  pending,
  error,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  hourlyPrice: number;
  requirePin: boolean;
  pending: boolean;
  error: string | null;
  onSubmit: (input: TimePurchaseSubmit) => void;
}) {
  const [mode, setMode] = useState<SessionMode>("payment");
  const [amount, setAmount] = useState("");
  const [minutes, setMinutes] = useState("");
  const [pin, setPin] = useState("");

  useEffect(() => {
    if (open) {
      setAmount("");
      setMinutes("");
      setPin("");
    }
  }, [open]);

  const amountValue = Number(amount);
  const minutesValue = Number(minutes);
  const valid =
    (mode === "payment" ? amountValue > 0 : Number.isInteger(minutesValue) && minutesValue > 0) &&
    (!requirePin || pin.length > 0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    const input: TimePurchaseSubmit =
      mode === "payment" ? { mode, amount_paid: amountValue } : { mode, minutes: minutesValue };
    if (requirePin) input.admin_pin = pin;
    onSubmit(input);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <Tabs value={mode} onValueChange={(v) => setMode(v === "manual" ? "manual" : "payment")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="payment">
                <Banknote className="mr-1.5 size-4" /> Por pagamento
              </TabsTrigger>
              <TabsTrigger value="manual">
                <Clock className="mr-1.5 size-4" /> Por duração
              </TabsTrigger>
            </TabsList>

            <TabsContent value="payment" className="space-y-3 pt-3">
              <div className="space-y-2">
                <Label htmlFor="tp-amount">Valor recebido (Kz)</Label>
                <Input
                  id="tp-amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  placeholder="Ex.: 250"
                  className="h-11 text-lg"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {AMOUNTS.map((a) => (
                  <Button
                    key={a}
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setAmount(String(a))}
                  >
                    {formatKz(a)}
                  </Button>
                ))}
              </div>
              <Preview
                label="Tempo de jogo"
                value={
                  amountValue > 0
                    ? formatDuration(secondsForPayment(amountValue, hourlyPrice))
                    : "—"
                }
                hourlyPrice={hourlyPrice}
              />
            </TabsContent>

            <TabsContent value="manual" className="space-y-3 pt-3">
              <div className="space-y-2">
                <Label htmlFor="tp-minutes">Duração (minutos)</Label>
                <Input
                  id="tp-minutes"
                  inputMode="numeric"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))}
                  placeholder="Ex.: 30"
                  className="h-11 text-lg"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {MINUTES.map((m) => (
                  <Button
                    key={m}
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setMinutes(String(m))}
                  >
                    {formatDuration(m * 60)}
                  </Button>
                ))}
              </div>
              <Preview
                label="Valor a cobrar"
                value={minutesValue > 0 ? formatKz(costForMinutes(minutesValue, hourlyPrice)) : "—"}
                hourlyPrice={hourlyPrice}
              />
            </TabsContent>
          </Tabs>

          {requirePin ? <PinField id="tp-pin" value={pin} onChange={setPin} /> : null}

          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valid || pending}>
              {pending ? "A confirmar…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Preview({
  label,
  value,
  hourlyPrice,
}: {
  label: string;
  value: string;
  hourlyPrice: number;
}) {
  return (
    <div className="rounded-xl border bg-secondary/50 p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="font-display text-xl font-semibold">{value}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Estimativa a {formatKz(hourlyPrice)} por hora. O valor final é confirmado pelo servidor
        local.
      </p>
    </div>
  );
}
