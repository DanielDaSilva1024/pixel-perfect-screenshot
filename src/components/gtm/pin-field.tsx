import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PinField({
  id,
  value,
  onChange,
  label = "PIN de administrador",
  autoFocus = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={12}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className="timer-digits h-11 text-center text-lg tracking-[0.5em]"
        placeholder="••••"
      />
    </div>
  );
}
