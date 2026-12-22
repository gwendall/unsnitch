import type { AppProfile } from "../types.js";

/**
 * Applications queued for hands-on field audit.
 * We only ship scanner and cleaner rules after verifying real processes,
 * config paths, and network/memory behavior on a live machine.
 */
export const QUEUED_APPS: readonly AppProfile[] = [
  {
    slug: "claude-code",
    name: "Claude Code & Claude Desktop",
    vendor: "Anthropic",
    category: "Desktop AI & Coding Agent",
    status: "queued",
    platforms: ["macOS", "Linux"],
    tagline: "Queued for field audit: local transcripts, remote bridges, MCP configs, and telemetry toggles.",
    summary:
      "We are auditing ~/.claude, Claude Desktop / Cowork background helpers, telemetry env vars, remote control sessions, and local memory files. Contributions with reproducible evidence are welcome on GitHub.",
    cliScanCommand: "npx -y github:gwendall/unsnitch scan --app claude-code",
    surfaces: [],
    manualSteps: [],
    plannedChecks: [
      "Audit ~/.claude/projects transcripts, auto-memory files, and settings.json telemetry switches",
      "Inspect Claude Desktop MCP server launches, background LaunchAgents, and Cowork helpers",
      "Document exact opt-out flags for remote control and training/feedback telemetry",
    ],
  },
  {
    slug: "cursor",
    name: "Cursor",
    vendor: "Anysphere",
    category: "AI Code Editor",
    status: "queued",
    platforms: ["macOS", "Linux", "Windows"],
    tagline: "Queued for field audit: codebase indexing, background agents, privacy mode flags, and telemetry.",
    summary:
      "Planned audit of Cursor codebase indexing state, local caches, privacy mode enforcement, background agent bridges, and workspace-level exclusions (.cursorignore).",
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
    category: "AI Code Editor",
    status: "queued",
    platforms: ["macOS", "Linux", "Windows"],
    tagline: "Queued for field audit: local language server indexing, memories, and telemetry endpoints.",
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
    slug: "raycast-ai",
    name: "Raycast AI",
    vendor: "Raycast",
    category: "Desktop Launcher & AI",
    status: "queued",
    platforms: ["macOS"],
    tagline: "Queued for field audit: clipboard history, screen context, and AI extension permissions.",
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
];
