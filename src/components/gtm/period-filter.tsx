import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PERIODS, type Period } from "@/utils/periods";

export function PeriodFilter({
  period,
  from,
  to,
  onChange,
}: {
  period: Period;
  from: string;
  to: string;
  onChange: (patch: { periodo?: Period; de?: string; ate?: string }) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div
        role="group"
        aria-label="Período"
        className="inline-flex flex-wrap gap-1 rounded-xl bg-secondary p-1"
      >
        {PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={period === p.value}
            onClick={() => onChange({ periodo: p.value })}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              period === p.value
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {period === "intervalo" ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="pf-from" className="text-xs">
              De
            </Label>
            <Input
              id="pf-from"
              type="date"
              value={from}
              onChange={(e) => onChange({ de: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pf-to" className="text-xs">
              Até
            </Label>
            <Input
              id="pf-to"
              type="date"
              value={to}
              onChange={(e) => onChange({ ate: e.target.value })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
