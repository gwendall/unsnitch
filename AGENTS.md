# unsnitch

Offline, zero-runtime-dependency CLI plus minimalist Next.js public audit registry (`unsnitch.ai` / `unsnitch.dev` / `unsnitch.sh`) documenting what AI desktop apps touch on your machine and how to clean them safely.

## Architecture and boundaries

- Compartmentalized per-app registry under `src/apps/<slug>/` (`meta.ts`, `paths.ts`, `rule.ts`), registered once in `src/apps/index.ts`.
- Single source of truth: `npm run sync:catalog` exports `src/apps/` to `web/src/data/catalog.generated.json`; `npm run check:catalog` blocks drift in CI.
- Dependencies point one way: `cli.ts` -> `adapters/*` + `planner.ts` + `format.ts` -> `apps/*` -> `toml-cleaner.ts` -> `types.ts`.
- Pure logic lives in `src/types.ts`, `src/toml-cleaner.ts`, `src/apps/*`, `src/planner.ts`, and `src/format.ts` (zero `node:fs` / `node:child_process` / `process.env` reads).
- Edge I/O lives only in `src/adapters/*` and `src/cli.ts`.
- Safety invariants:
  - `scan` is strictly read-only and never modifies files or signals processes.
  - `clean` backs up any edited config file (`<path>.bak-<timestamp>`, mode `0600`) before writing.
  - Process termination signals exact numeric PIDs only (`process.kill(pid, "SIGTERM")`), never pattern-based `pkill` or `killall`, and never touches standalone Codex CLI sessions.
  - Zero runtime dependencies and zero network calls in the CLI.
- File budget: every hand-written source file stays under 400 lines (tests under 600), enforced by `scripts/file_budget.py`.
- Copy rule: no em-dash or en-dash anywhere in source, docs, or output (`scripts/check-copy.mjs`).

## Proof commands

```bash
npm run check
cd web && npm run typecheck && npm run build
```

Individual rungs:
- `npm run typecheck` - strict CLI TypeScript check
- `npm run test` - CLI build + unit tests + catalog tests + real-entrypoint blind E2E tests
- `npm run check:catalog` - verifies `web/src/data/catalog.generated.json` matches `src/apps/`
- `npm run check:budget` - file line budget ratchet (`scripts/file_budget.py`)
- `npm run check:copy` - ASCII dash check across tracked files
- `cd web && npm run typecheck && npm run build` - Next.js static generation & typecheck
- Live read-only smoke check on the host: `node dist/cli.js scan --json`
