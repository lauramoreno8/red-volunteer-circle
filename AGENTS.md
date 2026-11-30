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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Demo state lives in `src/lib/store.ts` (browser localStorage, no backend); pages read it with `useDB()` and mutate only through `actions`. Why: one place for every flow until a real backend exists.
- Business rules are pure functions in `src/lib/rules.ts` with tests in `rules.test.ts`. Why: limits and ordering stay testable without UI.
- `AppShell` renders pages only after mount. Why: seeded dates and localStorage differ between server and browser.
- Each persona's screens are separate route files wrapped in `<Only personas>`; the per-persona menu is `NAV` in `app-shell.tsx`. Why: the "Ver como" switcher must never show a screen to the wrong role.
- Route `head()` uses `pageHead()` from `src/lib/brand.ts`. Why: consistent titles and social metadata.
- The impact dashboard merges the synthetic history (`src/lib/history.ts`) with rows derived from the live store. Why: trends need a year of data while new activity must show immediately.
- `tick()` restarts the seeded live jornada (`LIVE_DEMO_ID` in `store.ts`) whenever no jornada is running (`isRunning` in `rules.ts`). Why: seeded times are fixed in localStorage, so the in-progress demo would otherwise expire after a few hours.
