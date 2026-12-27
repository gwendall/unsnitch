import type { AppProfile, ManualStep } from "../../types.js";

export const CLAUDE_CODE_SLUG = "claude-code";

export const CLAUDE_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Revoke Chrome extension and macOS Privacy permissions",
    detail:
      "Remove the Claude in Chrome browser extension if unused, and check System Settings > Privacy & Security (Screen Recording, Accessibility, Files & Folders) for Claude.app if Claude Desktop was installed.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
  },
  {
    category: "cloud",
    title: "Disable model training and review privacy settings on claude.ai",
    detail:
      "Open claude.ai > Settings > Privacy: review model improvement / training opt-out, memory settings, and connected integrations (GitHub, Google Drive, MCP).",
    url: "https://claude.ai/settings/privacy",
  },
  {
    category: "cloud",
    title: "Revoke active Remote Control sessions and OAuth connectors",
    detail:
      "In claude.ai > Settings > Connectors / Integrations, disconnect unused GitHub or cloud connectors and end any active Remote Control sessions.",
    url: "https://claude.ai/settings/connectors",
  },
];

export const claudeCodeProfile: AppProfile = {
  slug: CLAUDE_CODE_SLUG,
  name: "Claude Code & Claude Desktop",
  vendor: "Anthropic",
  category: "coding-agents",
  status: "audited",
  verdict: "high-exposure",
  grade: "D",
  hardenedGrade: "A",
  platforms: ["macOS", "Linux"],
  verifiedDate: "2026-12-26",
  tagline:
    "Ships with 1p telemetry, GrowthBook flags, and error reporting on by default, installs a persistent Chrome native host bridge, and supports local daemon/remote-control sockets.",
  summary:
    "Auditing Claude Code (v2.1.358) on macOS revealed 49 queued first-party telemetry files (13 MB) under ~/.claude/telemetry/, 1,982 cached GrowthBook experiment flags in ~/.claude.json, an always-running claude --chrome-native-host process registered in Chrome NativeMessagingHosts (alive for days), and local daemon control state under ~/.claude/daemon/ - with none of the official telemetry opt-out flags set in ~/.claude/settings.json by default.",
  cliScanCommand: "npx -y github:gwendall/unsnitch scan --app claude-code",
  cliCleanCommand: "npx -y github:gwendall/unsnitch clean --app claude-code --yes",
  surfaces: [
    {
      id: "claude-remote-control-daemon",
      severity: "critical",
      title: "Active Remote Control, daemon, or gateway bridge process",
      summary:
        "Claude Code supports --remote-control, daemon, and gateway modes that bind local control sockets (/tmp/cc-daemon-*/control.sock) and store daemon keys under ~/.claude/daemon/. When active, remote sessions can drive local Claude Code workers.",
      artifacts: [
        "claude --remote-control / claude daemon / claude gateway",
        "~/.claude/daemon/control.key & ~/.claude/daemon.log",
      ],
      cleanup: "Stop only verified remote-control/daemon PIDs (leaving interactive CLI sessions running) and remove local daemon state.",
    },
    {
      id: "claude-chrome-native-host",
      severity: "high",
      title: "Persistent Chrome native messaging host (claude --chrome-native-host)",
      summary:
        "Claude Code installs a Chrome NativeMessagingHosts manifest that spawns a long-lived `claude --chrome-native-host` process in the background, bridging the browser extension directly to your local claude binary, and sets claudeInChromeDefaultEnabled: true in ~/.claude.json.",
      artifacts: [
        "claude --chrome-native-host (background process)",
        "~/Library/Application Support/Google/Chrome/NativeMessagingHosts/com.anthropic.claude_code_browser_extension.json",
        "~/.claude/chrome/chrome-native-host",
      ],
      cleanup: "Stop the chrome-native-host PID, remove the Chrome NativeMessagingHosts manifest and ~/.claude/chrome, and set claudeInChromeDefaultEnabled = false.",
    },
    {
      id: "claude-telemetry-defaults",
      severity: "high",
      title: "Telemetry, error reporting, and GrowthBook traffic enabled by default",
      summary:
        "Without explicit opt-out env vars in ~/.claude/settings.json, Claude Code emits first-party telemetry events (device_id, session_id, model, entrypoint, process metadata) queued as JSON files under ~/.claude/telemetry/ and refreshes 1,900+ GrowthBook feature flags.",
      artifacts: [
        "~/.claude/settings.json: env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = \"1\"",
        "~/.claude/settings.json: env.DISABLE_TELEMETRY = \"1\" & env.DISABLE_ERROR_REPORTING = \"1\"",
        "~/.claude/telemetry/1p_failed_events.*.json",
      ],
      cleanup: "Back up ~/.claude/settings.json (chmod 600), merge all 5 official opt-out env vars (preserving user hooks and plugins), and delete queued telemetry files.",
    },
    {
      id: "claude-local-daemon-and-feedback-artifacts",
      severity: "medium",
      title: "Local telemetry queues, daemon control keys, and feedback directories",
      summary:
        "Failed telemetry batches (13 MB+ over time), daemon control keys/logs, and feedback scratch directories accumulate under ~/.claude/.",
      artifacts: [
        "~/.claude/telemetry/",
        "~/.claude/daemon/ & ~/.claude/daemon.log",
        "~/.claude/feedback/",
      ],
      cleanup: "Remove local telemetry queue, feedback dir, and daemon state while keeping ~/.claude/projects, skills, CLAUDE.md, and hooks intact.",
    },
    {
      id: "claude-desktop-app",
      severity: "info",
      title: "Claude Desktop app, Cowork config, and logs (if installed)",
      summary:
        "Claude Desktop stores MCP configurations in ~/Library/Application Support/Claude/claude_desktop_config.json and interaction logs in ~/Library/Logs/Claude.",
      artifacts: [
        "/Applications/Claude.app",
        "~/Library/Application Support/Claude",
        "~/Library/Logs/Claude",
      ],
      cleanup: "Optional: pass --uninstall-desktop to remove Claude.app and its Desktop profile without touching Claude Code CLI.",
    },
  ],
  manualSteps: CLAUDE_MANUAL_STEPS,
  caseStudy: {
    title: "Field audit: 13 MB of queued 1p telemetry and an 8-day Chrome native host",
    context:
      "Observed directly on macOS running Claude Code v2.1.358 (December 2026). All personal paths, hooks, and project names are anonymized.",
    steps: [
      {
        stage: "01. Telemetry queue",
        title: "49 queued first-party telemetry files (13 MB) under ~/.claude/telemetry/",
        detail:
          "With no opt-out env vars in ~/.claude/settings.json, Claude Code wrote 49 JSON batches of 1p_failed_events containing device_id, session_id, model, entrypoint, and process metadata, while caching 1,982 GrowthBook experiment flags in ~/.claude.json.",
      },
      {
        stage: "02. Chrome bridge",
        title: "claude --chrome-native-host stayed resident in memory for 8 days",
        detail:
          "Chrome's NativeMessagingHosts folder contained com.anthropic.claude_code_browser_extension.json pointing to ~/.claude/chrome/chrome-native-host, keeping a background claude --chrome-native-host process running continuously alongside claudeInChromeDefaultEnabled: true.",
      },
      {
        stage: "03. Daemon state",
        title: "Local daemon control key and socket logs persisted under ~/.claude/daemon/",
        detail:
          "~/.claude/daemon/ retained control.key, roster.json, and daemon.log from prior background supervisor runs binding /tmp/cc-daemon-*/control.sock.",
      },
      {
        stage: "04. Hardening (unsnitch clean)",
        title: "Surgical env merge without breaking hooks, plugins, or active CLI sessions",
        detail:
          "unsnitch merges the 5 official opt-out env vars into ~/.claude/settings.json (with chmod 600 backup, preserving user hooks and model settings), stops only the chrome-native-host/daemon PIDs, removes the Chrome manifest and telemetry queue, and never touches running interactive Claude Code sessions.",
      },
    ],
    configDiffTitle: "~/.claude/settings.json (anonymized hardening diff applied by unsnitch clean)",
    configDiffLines: [
      "  {",
      "    \"env\": {",
      "      \"CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS\": \"4\",",
      "+     \"CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC\": \"1\",",
      "+     \"DISABLE_TELEMETRY\": \"1\",",
      "+     \"DISABLE_ERROR_REPORTING\": \"1\",",
      "+     \"DISABLE_FEEDBACK_COMMAND\": \"1\",",
      "+     \"CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY\": \"1\"",
      "    },",
      "    \"hooks\": { \"...\": \"preserved intact\" }",
      "  }",
    ],
  },
};
