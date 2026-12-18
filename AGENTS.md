# unsnitch

Offline, zero-runtime-dependency CLI that audits and cleans AI desktop app cloud bridges, config injections, background helpers, and local memories on macOS (`unsnitch.ai` / `unsnitch.dev` / `unsnitch.sh`).

## Architecture and boundaries

- Dependencies point one way: `cli.ts` -> `adapters/*` + `planner.ts` + `format.ts` -> `rules/*` -> `toml-cleaner.ts` -> `types.ts`.
- Pure logic lives in `src/types.ts`, `src/toml-cleaner.ts`, `src/rules/*`, `src/planner.ts`, and `src/format.ts`. None of them import `node:fs`, `node:child_process`, or read `process.env`.
- Edge I/O lives only in `src/adapters/*` and `src/cli.ts`.
- Safety invariants:
  - `scan` is strictly read-only and never modifies files or signals processes.
  - `clean` backs up any edited config file (`<path>.bak-<timestamp>`, mode `0600`) before writing.
  - Process termination signals exact numeric PIDs only (`process.kill(pid, "SIGTERM")`), never pattern-based `pkill` or `killall`, and never touches standalone Codex CLI sessions (`/opt/homebrew/.../codex`).
  - Zero runtime dependencies and zero network calls.
- File budget: every hand-written source file stays under 400 lines (tests under 600), enforced by `scripts/file_budget.py`.
- Copy rule: no em-dash or en-dash anywhere in source, docs, or output (`scripts/check-copy.mjs`).

## Proof commands

Run the full verification ladder before committing or pushing:

```bash
npm run check
```

Individual rungs:
- `npm run typecheck` - strict TypeScript typecheck
- `npm run test` - build + unit tests + entrypoint E2E and blind scenario tests (`node --test`)
- `npm run check:budget` - file line budget ratchet (`scripts/file_budget.py`)
- `npm run check:copy` - ASCII dash check across tracked files
- Live read-only smoke check on the host: `node dist/cli.js scan --json`
