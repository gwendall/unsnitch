# unsnitch

See what your AI tools touch on your machine. Cut the cloud bridges, clean silent config injections, and harden local CLI privacy defaults in one command - directly from a URL, with no npm registry required.

- **Website:** https://unsnitch.ai (`unsnitch.dev`, `unsnitch.sh`)
- **Standalone zero-dependency bundle:** auditable single-file ESM ([`unsnitch.mjs`](https://unsnitch.ai/unsnitch.mjs)), 100% offline when executed, read-only by default, MIT licensed.

## Run right now (no npm registry needed)

Pick whichever URL method you trust most (requires Node.js >= 20):

```bash
# Option 1: Directly from GitHub (installs zero dependencies)
npx -y github:gwendall/unsnitch

# Option 2: Direct URL runner (no npm or npx needed)
curl -fsSL https://unsnitch.ai/run.sh | sh

# Option 3: Inspect the single-file source first, then run locally
curl -fsSL https://unsnitch.ai/unsnitch.mjs -o unsnitch.mjs
less unsnitch.mjs
node unsnitch.mjs scan
```

### Common commands

```bash
# List audited and queued apps
npx -y github:gwendall/unsnitch list

# Read-only audit across all audited apps (or one via --app)
npx -y github:gwendall/unsnitch scan
npx -y github:gwendall/unsnitch scan --app openai-chatgpt-codex

# Preview exact cleanup and hardening actions (dry run)
npx -y github:gwendall/unsnitch clean --dry-run

# Apply local cleanup + Codex CLI privacy hardening (creates chmod 600 backups first)
npx -y github:gwendall/unsnitch clean --yes

# Also remove /Applications/ChatGPT.app and its Electron profile
# (keeps standalone Homebrew Codex CLI and ~/.codex sessions intact)
npx -y github:gwendall/unsnitch clean --yes --uninstall-desktop

# Open macOS Privacy & Security panes + print cloud account checklist
npx -y github:gwendall/unsnitch checklist --open
```

Passing arguments with the shell runner works the same way via `sh -s --`:

```bash
curl -fsSL https://unsnitch.ai/run.sh | sh -s -- clean --dry-run
curl -fsSL https://unsnitch.ai/run.sh | sh -s -- clean --yes --uninstall-desktop
```

## Field case study (anonymized)

Why we built `unsnitch` (observed on macOS, December 2026):

1. **Symptom:** A developer using standalone Homebrew Codex CLI installed the unified `ChatGPT.app` to try Skydive. Later on the ChatGPT mobile app, the assistant referenced code from a private local repo that was never uploaded. Back on the Mac, standalone terminal Codex sessions started throwing macOS AppleScript popups asking permission to control `Codex Computer Use`.
2. **Audit (`unsnitch scan`):** No full-disk indexer or `skysight` history existed. `ChatGPT.app` had mounted `~/.codex`, spawned `codex exec-server --remote https://codex-cloud-environments.chatgpt.com/api` alongside repos already marked `trusted`, and injected `SkyComputerUseClient`, `computer-use` plugins, and `[mcp_servers.node_repl]` into `~/.codex/config.toml` (propagating to symlinked CLI profiles).
3. **Cleanup (`unsnitch clean --yes --uninstall-desktop`):** Stopped only the desktop bridge PIDs, backed up `config.toml` (`chmod 600`), stripped the injected blocks while preserving personal hooks and trusted projects, and removed `ChatGPT.app` and `~/.codex/computer-use`.
4. **Day-4 rebound:** Four days later, re-running `unsnitch scan` caught `~/.codex/computer-use/Codex Computer Use.app` back on disk. `codex-cli 0.179.0` ships with `computer_use = true`, `external_agent_memory_import = true`, and analytics enabled by default. `unsnitch` now writes explicit opt-out blocks (`[analytics] enabled = false`, `[feedback] enabled = false`, `[features] computer_use / external_agent_memory_import / memories = false`) and clears stale Remote Control keys from `.codex-global-state.json`.

## Modular per-app architecture

Every application lives in its own compartment under `src/apps/<slug>/` across 4 AI-first categories (`coding-agents`, `agent-wrappers`, `ai-editors`, `ai-desktop-context`):

```text
src/apps/
  index.ts                   # Central registry powering both CLI and unsnitch.ai
  upcoming.ts                # Queued AI-first apps awaiting live field audits
  openai-chatgpt-codex/      # Audited (High exposure) - ChatGPT Desktop / Skydive / Codex
  grok-bot/                  # Audited (High exposure) - Grok Bot Desktop
  claude-code/               # Audited (High exposure) - Claude Code & Claude Desktop
  t3-code/                   # Audited (High exposure) - T3 Code (Beta)
  opencode/                  # Audited (Clean) - OpenCode CLI
```

`npm run build:bundle` builds the unminified single-file bundle (`bin/unsnitch.mjs` and `web/public/unsnitch.mjs`), and `npm run sync:catalog` exports `src/apps/` to `web/src/data/catalog.generated.json`. Both are drift-checked in CI.

## Safety guarantees

- `scan` never writes to disk or signals any process.
- `clean` backs up edited files (`*.bak-<timestamp>`, mode `0600`) and preserves symlinks.
- Only verified desktop bridge/helper PIDs are signaled (`SIGTERM` by exact PID). Standalone Homebrew CLI sessions are never touched.
- Every file deletion is gated by an explicit path allowlist.

## Development

```bash
npm install
npm run build:bundle && npm run sync:catalog && npm run check

# Next.js web app (unsnitch.ai)
cd web && npm install && npm run build
```

## License

MIT
