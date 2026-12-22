import type { AppProfile, ManualStep } from "../../types.js";

export const OPENAI_CHATGPT_CODEX_SLUG = "openai-chatgpt-codex";

export const OPENAI_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Revoke Screen Recording",
    detail:
      "System Settings > Privacy & Security > Screen & System Audio Recording: disable ChatGPT, Skydive, and Codex Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
  },
  {
    category: "macos",
    title: "Revoke Accessibility",
    detail:
      "System Settings > Privacy & Security > Accessibility: remove ChatGPT, Skydive, and Codex Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
  },
  {
    category: "macos",
    title: "Revoke Automation",
    detail:
      "System Settings > Privacy & Security > Automation: uncheck Codex Computer Use under terminal apps (cmux, Terminal) and IDE apps under ChatGPT.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation",
  },
  {
    category: "macos",
    title: "Revoke Files & Folders and Full Disk Access",
    detail:
      "System Settings > Privacy & Security > Files & Folders and Full Disk Access: disable ChatGPT and Codex.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles",
  },
  {
    category: "cloud",
    title: "Disconnect this Mac from ChatGPT Remote Control",
    detail:
      "Open chatgpt.com > Settings > Connections (and chatgpt.com/codex) and remove any local or remote environment linked to this machine.",
    url: "https://chatgpt.com/codex",
  },
  {
    category: "cloud",
    title: "Purge and disable ChatGPT Memory",
    detail:
      "Open chatgpt.com > Settings > Personalization > Memory > Manage: delete saved memories (toggling Memory off does not erase existing ones), then turn off Reference saved memories and Reference chat history.",
    url: "https://chatgpt.com/#settings/Personalization",
  },
  {
    category: "cloud",
    title: "Audit Connected Apps (GitHub, Drive)",
    detail:
      "Open chatgpt.com > Settings > Connected Apps and disconnect GitHub or other code connectors, then revoke OAuth and GitHub App tokens on GitHub.",
    url: "https://github.com/settings/applications",
  },
  {
    category: "cloud",
    title: "Delete affected chats and disable model training",
    detail:
      "Delete affected chats plus Settings > Archived chats, and turn OFF Settings > Data controls > Improve the model for everyone.",
    url: "https://chatgpt.com/#settings/DataControls",
  },
];

export const openaiChatGptCodexProfile: AppProfile = {
  slug: OPENAI_CHATGPT_CODEX_SLUG,
  name: "ChatGPT Desktop / Skydive / Codex",
  vendor: "OpenAI",
  category: "Desktop AI & Coding Agent",
  status: "audited",
  platforms: ["macOS"],
  verifiedDate: "2026-12-22",
  tagline:
    "Shares ~/.codex with Codex CLI, launches a cloud exec-server bridge, injects hooks, and enables Codex CLI computer_use, memory import, and analytics by default.",
  summary:
    "Launching the unified macOS ChatGPT.app (for example to try Skydive) mounts your existing ~/.codex directory, registers your Mac with OpenAI Remote Control, spawns a remote exec-server connected to codex-cloud-environments.chatgpt.com, and rewrites ~/.codex/config.toml. Independently, Codex CLI 0.179+ ships with computer_use, external_agent_memory_import, and analytics enabled by default, which can recreate ~/.codex/computer-use even after ChatGPT.app is closed.",
  cliScanCommand: "npx unsnitch scan --app openai-chatgpt-codex",
  cliCleanCommand: "npx unsnitch clean --app openai-chatgpt-codex --yes",
  surfaces: [
    {
      id: "remote-exec-server",
      severity: "critical",
      title: "Persistent cloud exec-server bridge",
      summary:
        "ChatGPT.app spawns a background codex exec-server connected to codex-cloud-environments.chatgpt.com. Combined with repos marked trusted in ~/.codex/config.toml, ChatGPT mobile and web sessions can reach local environment context while the desktop app runs.",
      artifacts: [
        "/Applications/ChatGPT.app/.../codex exec-server --remote https://codex-cloud-environments.chatgpt.com/api",
        "~/.codex/.codex-global-state.json (electron-local-remote-control-installation-id)",
      ],
      cleanup: "Stop the exact exec-server PID and disconnect the Mac in chatgpt.com > Settings > Connections.",
    },
    {
      id: "config-toml-injections",
      severity: "high",
      title: "Silent injections into ~/.codex/config.toml",
      summary:
        "ChatGPT.app writes a SkyComputerUseClient notify hook, computer-use plugins, and [mcp_servers.node_repl] directly into ~/.codex/config.toml. Any standalone Codex CLI session (or symlinked account config) then spawns ChatGPT.app helpers and triggers macOS AppleScript prompts.",
      artifacts: [
        "~/.codex/config.toml: notify = [...SkyComputerUseClient, turn-ended]",
        "~/.codex/config.toml: [mcp_servers.node_repl] & [plugins.*@openai-bundled]",
        "/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node_repl",
      ],
      cleanup: "Back up config.toml (chmod 600), strip only injected blocks, and stop stray node_repl PIDs.",
    },
    {
      id: "skysight-history",
      severity: "high",
      title: "Computer History (Skysight) plain-text summaries",
      summary:
        "When enabled, macOS Computer History captures accessibility interaction events, summarizes them through an ephemeral session, and stores plain-text Markdown timelines locally.",
      artifacts: ["~/.codex/memories/extensions/skysight/"],
      cleanup: "Disable Computer History in ChatGPT.app and remove the local skysight directory.",
    },
    {
      id: "sky-helper-bundle",
      severity: "medium",
      title: "Skydive / Codex Computer Use local helper bundle",
      summary:
        "Installed under ~/.codex/computer-use with its own cache and plist. Runs SkyComputerUseService and accepts AppleScript notifications from Codex CLI hooks.",
      artifacts: [
        "~/.codex/computer-use/Codex Computer Use.app",
        "~/Library/Caches/com.openai.sky.CUAService",
        "~/Library/Preferences/com.openai.sky.CUAService.plist",
      ],
      cleanup: "Stop SkyComputerUseService by PID and remove the helper bundle, cache, and plist.",
    },
    {
      id: "codex-cli-privacy-defaults",
      severity: "medium",
      title: "Codex CLI telemetry, computer_use, and external memory import enabled by default",
      summary:
        "Even without ChatGPT.app, Codex CLI (0.179+) defaults to analytics enabled, feedback enabled, computer_use = true (which recreates ~/.codex/computer-use/Codex Computer Use.app), and external_agent_memory_import = true (importing memories from other local agents).",
      artifacts: [
        "~/.codex/config.toml: [analytics] enabled = false & [feedback] enabled = false",
        "~/.codex/config.toml: [features] computer_use = false, external_agent_memory_import = false, memories = false",
      ],
      cleanup: "unsnitch clean writes these explicit opt-out blocks into ~/.codex/config.toml while preserving all personal hooks and projects.",
    },
    {
      id: "desktop-electron-profile",
      severity: "info",
      title: "ChatGPT.app bundle and Electron profile",
      summary:
        "Re-opening /Applications/ChatGPT.app re-injects hooks into ~/.codex/config.toml and restarts the remote exec-server. Uninstalling it leaves Homebrew Codex CLI intact.",
      artifacts: [
        "/Applications/ChatGPT.app",
        "~/Library/Application Support/Codex",
        "~/Library/Caches/com.openai.codex",
      ],
      cleanup: "Optional: pass --uninstall-desktop to remove ChatGPT.app and its Electron profile.",
    },
  ],
  manualSteps: OPENAI_MANUAL_STEPS,
};
