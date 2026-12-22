<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game Time Manager

- Local-first: the UI talks only to the local FastAPI backend through `src/api` (`GtmApi` in `contract.ts`). No Lovable Cloud, server functions or external APIs — the product must run offline on one PC.
- Data is fetched in the browser with React Query hooks (`src/hooks/queries.ts`), never in route loaders: the backend is on the user's 127.0.0.1 and is unreachable from SSR.
- The mock API (`src/api/mock.ts`) is dev-only and loaded by dynamic import; never fall back to it or fake success when the real backend fails.
- No remote assets (fonts, CDNs, analytics): fonts live in `public/fonts`. `bun run build:offline` must keep producing a self-contained `dist/offline`.
- The backend is authoritative for time, prices and PIN checks; the UI only previews. Update `docs/API.md` whenever the contract changes.
