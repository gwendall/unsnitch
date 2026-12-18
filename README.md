# unsnitch

See what your AI tools touch on your machine. Cut the cloud bridges, clean silent config injections, and lock down local memories in one command.

- **Website:** https://unsnitch.ai (`unsnitch.dev`, `unsnitch.sh`)
- **CLI:** zero runtime dependencies, 100% offline, read-only by default, MIT licensed.

## Quick start

```bash
# 1. List audited and queued apps
npx unsnitch list

# 2. Read-only audit across all audited apps (or scope to one with --app)
npx unsnitch scan
npx unsnitch scan --app openai-chatgpt-codex

# 3. Preview exact cleanup actions (dry run)
npx unsnitch clean --dry-run

# 4. Apply local cleanup (backs up config files first, chmod 600)
npx unsnitch clean --yes

# 5. Optional: also remove ChatGPT.app and its Electron profile
#    (keeps standalone Homebrew Codex CLI and ~/.codex sessions intact)
npx unsnitch clean --yes --uninstall-desktop

# 6. Print (or open on macOS) manual Privacy & cloud account checklist
npx unsnitch checklist --open
```

## Modular per-app architecture

Every application lives in its own compartment under `src/apps/<slug>/`:

```text
src/apps/
  index.ts                   # Central registry powering both CLI and web/
  upcoming.ts                # Queued apps awaiting live field audits
  openai-chatgpt-codex/
    meta.ts                  # Verified public dossier + manual lockdown steps
    paths.ts                 # Filesystem paths inspected for this app
    rule.ts                  # Pure scanner + cleaner logic
```

Running `npm run sync:catalog` exports `src/apps/` to `web/src/data/catalog.generated.json` so the CLI and https://unsnitch.ai never drift.

## Safety guarantees

- `scan` never writes to disk or signals any process.
- `clean` backs up edited configs (`config.toml.bak-<timestamp>`, mode `0600`) and preserves symlinks.
- Only verified desktop bridge/helper PIDs are signaled (`SIGTERM` by exact PID). Standalone Homebrew CLI sessions are never touched.
- Every file deletion is gated by an explicit path allowlist.

## Development

```bash
npm install
npm run check

# Next.js web app (unsnitch.ai)
cd web && npm install && npm run build
```

## License

MIT
