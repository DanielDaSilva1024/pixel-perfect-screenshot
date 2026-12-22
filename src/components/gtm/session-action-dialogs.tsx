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

import { PinField } from "./pin-field";

interface BaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requirePin: boolean;
  pending: boolean;
  error: string | null;
}

function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive">
      {error}
    </p>
  );
}

export function ReduceTimeDialog({
  onSubmit,
  ...props
}: BaseProps & { onSubmit: (input: { minutes: number; admin_pin?: string }) => void }) {
  const [minutes, setMinutes] = useState("");
  const [pin, setPin] = useState("");
  useEffect(() => {
    if (props.open) {
      setMinutes("");
      setPin("");
    }
  }, [props.open]);
  const value = Number(minutes);
  const valid = Number.isInteger(value) && value > 0 && (!props.requirePin || pin.length > 0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    onSubmit(props.requirePin ? { minutes: value, admin_pin: pin } : { minutes: value });
  };
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Remover tempo</DialogTitle>
            <DialogDescription>
              Retira minutos à sessão em curso. O valor já recebido não é alterado.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rt-minutes">Minutos a remover</Label>
            <Input
              id="rt-minutes"
              inputMode="numeric"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex.: 10"
              className="h-11 text-lg"
            />
          </div>
          {props.requirePin ? <PinField id="rt-pin" value={pin} onChange={setPin} /> : null}
          <ErrorLine error={props.error} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => props.onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valid || props.pending}>
              {props.pending ? "A confirmar…" : "Remover tempo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EndSessionDialog({
  expired,
  computerName,
  onSubmit,
  ...props
}: BaseProps & {
  expired: boolean;
  computerName: string;
  onSubmit: (input: { admin_pin?: string }) => void;
}) {
  const [pin, setPin] = useState("");
  useEffect(() => {
    if (props.open) setPin("");
  }, [props.open]);
  const valid = !props.requirePin || pin.length > 0;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    onSubmit(props.requirePin ? { admin_pin: pin } : {});
  };
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{expired ? "Libertar computador" : "Terminar sessão"}</DialogTitle>
            <DialogDescription>
              {expired
                ? `A sessão de ${computerName} fica fechada no histórico e o computador volta a estar disponível.`
                : `A sessão de ${computerName} termina agora e o tempo que resta é perdido.`}
            </DialogDescription>
          </DialogHeader>
          {props.requirePin ? (
            <PinField id="es-pin" value={pin} onChange={setPin} autoFocus />
          ) : null}
          <ErrorLine error={props.error} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => props.onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant={expired ? "default" : "destructive"}
              disabled={!valid || props.pending}
            >
              {props.pending ? "A confirmar…" : expired ? "Libertar computador" : "Terminar sessão"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
