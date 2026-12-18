# unsnitch

Audit and clean AI desktop app cloud bridges, config injections, background helpers, and local memories on macOS.

- **Website:** `unsnitch.ai` / `unsnitch.dev` / `unsnitch.sh`
- **Zero runtime dependencies.** Offline, read-only by default, no telemetry, no network calls.

## Why this exists

Installing the unified macOS **ChatGPT Desktop app** (for example, to try **Skydive**) shares `~/.codex` with your local **Codex CLI**. Just launching `ChatGPT.app` can:

1. **Expose your local environment to OpenAI's cloud:** It spawns a persistent `codex exec-server --remote https://codex-cloud-environments.chatgpt.com/api` ("Remote Control" / Local Work Sync). Combined with repos already marked `trusted` in `~/.codex/config.toml`, ChatGPT on mobile/web can pull context from your local codebase without you explicitly uploading files.
2. **Inject hooks and MCP servers into `~/.codex/config.toml`:** It adds `notify` (`SkyComputerUseClient`), `computer-use` / `unified-computer-use` plugins, and `[mcp_servers.node_repl]`, causing standalone Codex CLI sessions to spawn `ChatGPT.app` helpers and trigger macOS AppleScript prompts for `"Codex Computer Use"`.
3. **Store local workflow history/helpers:** Computer History (`~/.codex/memories/extensions/skysight/`) and `~/.codex/computer-use/Codex Computer Use.app`.

## Quick start

```bash
# 1. Read-only audit (changes nothing)
npx unsnitch

# 2. Preview exact cleanup actions (dry run)
npx unsnitch clean --dry-run

# 3. Apply local cleanup (backs up ~/.codex/config.toml first, preserves chmod 600)
npx unsnitch clean --yes

# 4. Also remove /Applications/ChatGPT.app and its Electron profile
#    (keeps standalone Homebrew Codex CLI and ~/.codex sessions intact)
npx unsnitch clean --yes --uninstall-desktop

# 5. Print (or open on macOS) manual Privacy & chatgpt.com checklist
npx unsnitch checklist
npx unsnitch checklist --open
```

## Safety guarantees

- `scan` never writes to disk or signals any process.
- `clean` backs up `~/.codex/config.toml` (`config.toml.bak-<timestamp>`, mode `0600`) before editing and follows symlinks without breaking them.
- Only `ChatGPT.app` / `SkyComputerUseService` / `exec-server` / `node_repl` PIDs are signaled (`SIGTERM` by exact numeric PID). Standalone Homebrew `codex` CLI sessions are never touched.
- Every file deletion is restricted to an explicit allowlist of OpenAI desktop helper/cache paths.
- JSON output (`--json`) and CI exit codes (`scan --fail-on-findings`) are supported out of the box.

## Development

```bash
npm install
npm run check
```

## License

MIT
