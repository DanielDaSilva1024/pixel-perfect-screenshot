# Game Time Manager

Interface web local para gerir sessões, tempo e pagamentos numa casa de jogos.
Funciona sem internet, servida pelo backend local (Python + FastAPI + SQLite) no próprio computador.

- `docs/API.md` — contrato da API que o backend local tem de implementar.
- `docs/INSTALACAO-OFFLINE.md` — como compilar e servir a interface sem internet.

```bash
bun install
bun run dev            # desenvolvimento com API simulada
bun run test           # testes
bun run build:offline  # ficheiros estáticos em dist/offline
```

Organização: `src/routes` (páginas), `src/layouts`, `src/components/gtm`, `src/hooks`,
`src/api` (ligação ao backend e API simulada), `src/types`, `src/utils`.
