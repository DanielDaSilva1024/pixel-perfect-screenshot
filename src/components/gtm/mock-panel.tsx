import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";

import { IS_MOCK } from "@/api";
import { Button } from "@/components/ui/button";

/** Ferramentas de teste. Só aparecem com a API simulada; não existem em produção. */
export function MockPanel() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<{ agentOnline: boolean; backendDown: boolean } | null>(null);

  useEffect(() => {
    if (!IS_MOCK) return;
    void import("@/api/mock").then((m) => setState(m.mockControls.state()));
  }, []);

  if (!IS_MOCK) return null;

  const act = async (fn: (c: typeof import("@/api/mock").mockControls) => void) => {
    const { mockControls } = await import("@/api/mock");
    fn(mockControls);
    setState(mockControls.state());
    await queryClient.invalidateQueries({ queryKey: ["gtm"] });
  };

  return (
    <section className="rounded-2xl border border-dashed border-warning/40 bg-warning/5 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-warning">
        <FlaskConical className="size-4" /> Ferramentas de teste (modo de demonstração)
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Dados simulados neste navegador. Nada disto é guardado no servidor local nem bloqueia o
        Windows.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => act((c) => c.advance(60))}>
          Avançar 1 min
        </Button>
        <Button size="sm" variant="secondary" onClick={() => act((c) => c.advance(600))}>
          Avançar 10 min
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => act((c) => c.setAgentOnline(!(state?.agentOnline ?? true)))}
        >
          {state?.agentOnline === false ? "Ligar agente" : "Desligar agente"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => act((c) => c.setBackendDown(!(state?.backendDown ?? false)))}
        >
          {state?.backendDown ? "Ligar servidor" : "Simular servidor em baixo"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => act((c) => c.reset())}>
          Repor dados de exemplo
        </Button>
      </div>
    </section>
  );
}
