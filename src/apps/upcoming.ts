import type { AppProfile } from "../types.js";

/**
 * AI-first applications queued for hands-on field audit across all four
 * registry categories. We only promote an app to `audited` (with a verdict
 * of `high-exposure`, `moderate-exposure`, or `clean`) after verifying real
 * processes, config paths, permissions, and network behavior on a live host.
 */
export const QUEUED_APPS: readonly AppProfile[] = [
  {
    slug: "opencode",
    name: "OpenCode",
    vendor: "SST",
    category: "coding-agents",
    status: "queued",
    platforms: ["macOS", "Linux"],
    tagline:
      "Queued for field audit: local HTTP server binding, session storage, MCP bridge defaults, and telemetry.",
    summary:
      "Planned audit of OpenCode local server exposure, config/auth files under ~/.opencode and ~/.local/share/opencode, share links, and outbound telemetry defaults.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app opencode",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Verify whether OpenCode stays clean locally or binds background servers / share links",
      "Inspect ~/.opencode and ~/.local/share/opencode session storage and credential modes",
      "Check outbound telemetry, auto-update, and provider key handling",
    ],
  },
  {
    slug: "gemini-cli",
    name: "Gemini CLI",
    vendor: "Google",
    category: "coding-agents",
    status: "queued",
    platforms: ["macOS", "Linux", "Windows"],
    tagline:
      "Queued for field audit: ~/.gemini telemetry flags, MCP extensions, and OAuth token storage.",
    summary:
      "Planned audit of Gemini CLI default telemetry (Clearcut / OpenTelemetry), local chat logs under ~/.gemini, and extension/MCP permissions.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app gemini-cli",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Check usageStatisticsEnabled and OTLP telemetry defaults in ~/.gemini/settings.json",
      "Inspect local OAuth token permissions and cached workspace summaries",
      "Document Google account activity and model-improvement opt-outs",
    ],
  },
  {
    slug: "conductor",
    name: "Conductor",
    vendor: "Melty Labs",
    category: "agent-wrappers",
    status: "queued",
    platforms: ["macOS"],
    tagline:
      "Queued for field audit: multi-agent worktree orchestration, underlying CLI config touches, and cloud sync.",
    summary:
      "Planned audit of Conductor desktop orchestration over Claude Code and Codex, checking for config injections, analytics SDKs, and macOS TCC permissions.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app conductor",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Verify whether Conductor modifies ~/.claude or ~/.codex configs or injects hooks",
      "Inspect Electron / native caches, telemetry endpoints, and remote relay capabilities",
      "Audit macOS Automation, Accessibility, and Files & Folders permissions",
    ],
  },
  {
    slug: "openclaw",
    name: "OpenClaw",
    vendor: "OpenClaw",
    category: "agent-wrappers",
    status: "queued",
    platforms: ["macOS", "Linux"],
    tagline:
      "Queued for field audit: persistent gateway daemon, messaging bridges, skill execution, and credential files.",
    summary:
      "Planned audit of OpenClaw always-on local gateway sockets, channel bridges (Telegram, WhatsApp, iMessage), cron/heartbeat daemons, and plaintext token stores.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app openclaw",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Detect running OpenClaw gateway daemons, LaunchAgents, and exposed local ports",
      "Inspect credential/session file permissions and third-party skill hooks",
      "Document safe gateway teardown and channel token revocation",
    ],
  },
  {
    slug: "cursor",
    name: "Cursor",
    vendor: "Anysphere",
    category: "ai-editors",
    status: "queued",
    platforms: ["macOS", "Linux", "Windows"],
    tagline:
      "Queued for field audit: codebase indexing, background agents, Privacy Mode flags, and telemetry.",
    summary:
      "Planned audit of Cursor codebase indexing state, local caches, Privacy Mode enforcement, background agent bridges, and workspace-level exclusions (.cursorignore).",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app cursor",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Verify Privacy Mode state in local Cursor settings and SQLite state stores",
      "Detect indexed workspaces, background agent helpers, and .cursorignore gaps",
      "Document cloud index deletion and account-level retention controls",
    ],
  },
  {
    slug: "windsurf",
    name: "Windsurf",
    vendor: "Codeium",
    category: "ai-editors",
    status: "queued",
    platforms: ["macOS", "Linux", "Windows"],
    tagline:
      "Queued for field audit: local language server indexing, Cascade memories, and telemetry endpoints.",
    summary:
      "Planned audit of Windsurf local indexing caches, Cascade memory storage, background language server daemons, and zero-data-retention controls.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app windsurf",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Inspect ~/.codeium / Windsurf local memory and indexing directories",
      "Audit background language server processes and telemetry flags",
      "Document cloud history wipe and workspace indexing opt-out",
    ],
  },
  {
    slug: "zed-ai",
    name: "Zed AI",
    vendor: "Zed Industries",
    category: "ai-editors",
    status: "queued",
    platforms: ["macOS", "Linux"],
    tagline:
      "Queued for field audit: telemetry defaults (metrics/diagnostics), agent panel context, and cloud sync.",
    summary:
      "Planned audit of Zed telemetry settings in ~/.config/zed/settings.json, local thread storage, MCP server configs, and Edit Prediction data handling.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app zed-ai",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Check telemetry.diagnostics and telemetry.metrics defaults in ~/.config/zed/settings.json",
      "Verify whether Zed keeps agent threads local-only (candidate for Clean verdict)",
      "Document Edit Prediction and cloud feature opt-outs",
    ],
  },
  {
    slug: "raycast-ai",
    name: "Raycast AI",
    vendor: "Raycast",
    category: "ai-desktop-context",
    status: "queued",
    platforms: ["macOS"],
    tagline:
      "Queued for field audit: clipboard history, screen context, and AI extension permissions.",
    summary:
      "Planned audit of Raycast AI context permissions (Accessibility, Screen Recording, Automation), local AI chat storage, and cloud sync settings.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app raycast-ai",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Inspect macOS TCC permissions granted to Raycast and AI extensions",
      "Audit local AI chat history caches and cloud sync toggles",
      "Document clean opt-out without breaking non-AI launcher features",
    ],
  },
  {
    slug: "ai-browsers",
    name: "AI Browsers (Atlas / Comet / Dia)",
    vendor: "OpenAI / Perplexity / BCNY",
    category: "ai-desktop-context",
    status: "queued",
    platforms: ["macOS"],
    tagline:
      "Queued for field audit: browser memory indexing, tab/DOM scraping, logged-in session access, and background updaters.",
    summary:
      "Planned audit of AI-first Chromium browsers that read authenticated tabs, store cross-site browsing memories, and run agentic page actions over your live cookies.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app ai-browsers",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Inspect local memory/history indexes and agentic browser automation profiles",
      "Audit background LaunchAgents, updaters, and telemetry toggles",
      "Document cloud memory wipe and per-site exclusion controls",
    ],
  },
  {
    slug: "granola",
    name: "Granola",
    vendor: "Granola",
    category: "ai-desktop-context",
    status: "queued",
    platforms: ["macOS"],
    tagline:
      "Queued for field audit: system audio capture hooks, calendar sync, local transcript caches, and cloud retention.",
    summary:
      "Planned audit of Granola macOS system-audio capture permissions, local meeting transcript storage, calendar OAuth scopes, and cloud note retention.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app granola",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Inspect local transcript caches and macOS Screen/System Audio Recording permissions",
      "Audit background helper processes and calendar integration scopes",
      "Document cloud transcript deletion and workspace sharing controls",
    ],
  },
  {
    slug: "wispr-flow",
    name: "Wispr Flow",
    vendor: "Wispr",
    category: "ai-desktop-context",
    status: "queued",
    platforms: ["macOS"],
    tagline:
      "Queued for field audit: Accessibility keystroke/app context reading, screen context, audio uploads, and Privacy Mode.",
    summary:
      "Planned audit of Wispr Flow always-on Accessibility context capture (reading active app windows for dictation context), local audio/transcript caches, and zero-retention toggles.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app wispr-flow",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Audit macOS Accessibility, Microphone, and Screen Recording permissions",
      "Inspect local audio/transcript caches and background LaunchAgents",
      "Document Privacy Mode and cloud dictation history deletion",
    ],
  },
];
