import type { AppProfile, ManualStep } from "../../types.js";

export const OPENCODE_SLUG = "opencode";

export const OPENCODE_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Optional strict offline / isolation env vars",
    detail:
      "OpenCode ships without product telemetry, but you can additionally disable update checks, model catalog fetches, and read-only ~/.claude skill discovery by exporting `OPENCODE_DISABLE_AUTOUPDATE=1`, `OPENCODE_DISABLE_MODELS_FETCH=1`, and `OPENCODE_DISABLE_CLAUDE_CODE=1`.",
  },
  {
    category: "macos",
    title: "Verify background service status",
    detail:
      "Run `opencode service status` to confirm no background API daemon is running, or `opencode service stop` to shut it down cleanly.",
  },
  {
    category: "cloud",
    title: "Revoke shared sessions or OpenTunnel links if previously enabled",
    detail:
      "OpenCode keeps sessions local unless you manually share them or run `opencode pair --remote` (OpenTunnel via opentunnel.xyz). Review opencode.ai/console only if you signed in to OpenCode Go or shared links.",
    url: "https://opencode.ai/console",
  },
];

export const opencodeProfile: AppProfile = {
  slug: OPENCODE_SLUG,
  name: "OpenCode",
  vendor: "SST",
  category: "coding-agents",
  status: "audited",
  verdict: "clean",
  grade: "A",
  platforms: ["macOS", "Linux"],
  verifiedDate: "2026-12-27",
  tagline:
    "Audited clean by default: zero telemetry SDKs, 0600 credential permissions, no hidden daemons, and strictly opt-in OpenTunnel remote access.",
  summary:
    "Auditing OpenCode v2.2.6 (~/.opencode/bin/opencode) on macOS confirmed a clean default posture: no PostHog, Sentry, Statsig, or first-party telemetry queue; strict 0600 permissions on auth.json, opencode.db, and service.json; no background LaunchAgents; no cross-tool config injections; and strictly opt-in remote access via OpenTunnel (`opencode pair --remote`, which warns before exposing the server). unsnitch still audits opt-in remote/tunnel flags, non-loopback binds, and auto-share settings when enabled.",
  cliScanCommand: "npx -y github:gwendall/unsnitch scan --app opencode",
  cliCleanCommand: "npx -y github:gwendall/unsnitch clean --app opencode --yes",
  surfaces: [
    {
      id: "opencode-optin-opentunnel-remote",
      severity: "high",
      title: "Opt-in OpenTunnel remote relay and background server (off by default)",
      summary:
        "OpenCode can expose a local background API server over opentunnel.xyz when you explicitly run `opencode pair --remote` or configure `remote: true` / non-loopback `hostname` in ~/.config/opencode/service.json. Default installs keep `opencode service` stopped and remote access disabled.",
      artifacts: [
        "opencode serve / opencode --service (only if manually started)",
        "~/.config/opencode/service.json (remote, remoteAccepted, hostname, cors)",
        "~/.local/state/opencode/service.json & tunnels/",
      ],
      cleanup:
        "If active, stop the background opencode serve PID (never touching interactive TUI sessions), reset remote/hostname/cors in service.json (chmod 600 backup), and remove tunnel state.",
    },
    {
      id: "opencode-optin-autoshare",
      severity: "medium",
      title: "Opt-in automatic session sharing (off by default)",
      summary:
        "Setting `share: \"auto\"` or `autoshare: true` in ~/.config/opencode/opencode.json automatically publishes sessions. By default, session sharing is manual/off.",
      artifacts: [
        "~/.config/opencode/opencode.json (share / autoshare)",
        "~/.config/opencode/opencode.jsonc",
      ],
      cleanup:
        "If enabled in opencode.json, unsnitch sets share to \"disabled\" and autoshare to false while preserving all provider and model settings.",
    },
    {
      id: "opencode-clean-defaults",
      severity: "info",
      title: "Verified clean defaults: zero telemetry SDKs and 0600 credential files",
      summary:
        "Live binary and filesystem inspection of OpenCode v2.2.6 found zero analytics/crash-reporting SDKs, zero LaunchAgents, zero writes into ~/.claude or ~/.codex, and 0600 permissions on auth.json, opencode.db, and service.json. Only update checks and models.opencode.ai catalog fetches occur unless disabled via env vars.",
      artifacts: [
        "~/.local/share/opencode/auth.json (verified 0600)",
        "~/.local/share/opencode/opencode.db (verified 0600)",
        "~/.config/opencode/service.json (verified 0600)",
      ],
      cleanup:
        "No cleanup needed on default installs. Optionally export OPENCODE_DISABLE_AUTOUPDATE=1, OPENCODE_DISABLE_MODELS_FETCH=1, and OPENCODE_DISABLE_CLAUDE_CODE=1.",
    },
  ],
  manualSteps: OPENCODE_MANUAL_STEPS,
  caseStudy: {
    title: "Field audit: why OpenCode earned our first Clean verdict",
    context:
      "Observed directly on macOS running OpenCode v2.2.6 (December 2026). Binary strings, config schemas, permissions, and live service state were inspected read-only.",
    steps: [
      {
        stage: "01. Telemetry check",
        title: "Zero PostHog, Sentry, Statsig, or first-party event queues",
        detail:
          "Inspecting the bundled v2.2.6 binary and ~/.local/share/opencode/ confirmed no product analytics SDK, no queued telemetry batches, and no hidden GrowthBook flag dump. The only default network helpers are models.opencode.ai and opencode.ai/update/api/, both disableable via official env vars.",
      },
      {
        stage: "02. File permissions",
        title: "Sensitive files written with strict 0600 permissions on disk",
        detail:
          "auth.json, opencode.db, and service.json were all created with mode 0600 (-rw-------). Even the OpenTunnel client explicitly enforces 0700 directories and 0600 key files when a user opts into remote pairing.",
      },
      {
        stage: "03. Remote & daemon posture",
        title: "Background server stopped by default; OpenTunnel requires explicit consent",
        detail:
          "`opencode service status` reported stopped, zero macOS LaunchAgents existed, and `opencode pair --remote` explicitly warns that it exposes the server to the internet before setting remoteAccepted in service.json.",
      },
      {
        stage: "04. Continuous guard (unsnitch scan)",
        title: "Clean exit 0 on default installs; alerts only if opt-in exposure is turned on",
        detail:
          "Running `unsnitch scan --app opencode` on a default install passes cleanly with zero actions, while still catching and reverting opt-in remote tunnels, 0.0.0.0 binds, wildcard CORS, overly permissive auth.json modes, or auto-share flags if ever enabled.",
      },
    ],
    configDiffTitle: "~/.config/opencode/service.json (only applied if opt-in remote exposure is detected)",
    configDiffLines: [
      "  {",
      "    \"password\": \"<preserved-local-service-password>\",",
      "-   \"remote\": true,",
      "-   \"remoteAccepted\": true,",
      "-   \"hostname\": \"0.0.0.0\"",
      "+   \"remote\": false,",
      "+   \"hostname\": \"127.0.0.1\"",
      "  }",
    ],
  },
};
