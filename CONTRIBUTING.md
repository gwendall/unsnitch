# Contributing a Field Audit to unsnitch

Every rule in `unsnitch` is backed by hands-on verification on a real machine. We never ship speculative paths or unverified privacy claims.

## Adding a new app module

1. Create a folder `src/apps/<slug>/` containing:
   - `paths.ts` - exact filesystem paths inspected for this app
   - `hardening.ts` - pure config/state cleaners (no `node:fs` or `process.env`)
   - `meta.ts` - public dossier (`AppProfile`), verified surfaces, manual macOS/cloud steps, and anonymized case study
   - `rule.ts` - pure `UnsnitchRule` returning findings, cleanup actions, and manual steps
2. Register the rule in `src/apps/index.ts` (and remove it from `src/apps/upcoming.ts` if it was queued).
3. Add only exact, minimal removal prefixes to the allowlist in `src/adapters/executor.ts`.
4. Add unit tests and a real-entrypoint blind E2E test in `src/__tests__/<slug>.test.ts` using an isolated temporary `HOME` and `UNSNITCH_PS_FIXTURE`.
5. Rebuild the standalone bundle and sync the web catalog:
   ```bash
   npm run build:bundle
   npm run sync:catalog
   npm run check
   cd web && npm run typecheck && npm run build
   ```

## Safety rules

- Never kill processes by name (`pkill` / `killall`); signal only verified numeric PIDs.
- Never stop standalone interactive developer CLI sessions unless explicitly targeting a remote bridge/daemon/helper process.
- Always back up edited user configs (`chmod 600`) and preserve personal hooks, projects, and symlinks.
- Anonymize all paths, repo names, emails, and IDs in docs, fixtures, and case studies.
