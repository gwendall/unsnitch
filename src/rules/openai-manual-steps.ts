import path from "node:path";
import type { ManualStep } from "../types.js";

export const OPENAI_MANUAL_STEPS: readonly ManualStep[] = [
  {
    category: "macos",
    title: "Revoke Screen Recording",
    detail:
      "System Settings -> Privacy & Security -> Screen & System Audio Recording: disable ChatGPT, Skydive, and Codex Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
  },
  {
    category: "macos",
    title: "Revoke Accessibility",
    detail:
      "System Settings -> Privacy & Security -> Accessibility: remove ChatGPT, Skydive, and Codex Computer Use.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
  },
  {
    category: "macos",
    title: "Revoke Automation",
    detail:
      "System Settings -> Privacy & Security -> Automation: uncheck Codex Computer Use under terminal apps (e.g. cmux, Terminal) and IDE apps under ChatGPT.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation",
  },
  {
    category: "macos",
    title: "Revoke Files & Folders / Full Disk Access",
    detail:
      "System Settings -> Privacy & Security -> Files & Folders and Full Disk Access: disable ChatGPT / Codex.",
    url: "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles",
  },
  {
    category: "cloud",
    title: "Disconnect this Mac from ChatGPT Remote Control / Codex",
    detail:
      "Open chatgpt.com -> Settings -> Connections (and chatgpt.com/codex) and remove any local or remote environment linked to this machine.",
    url: "https://chatgpt.com/codex",
  },
  {
    category: "cloud",
    title: "Purge and disable ChatGPT Memory",
    detail:
      "Open chatgpt.com -> Settings -> Personalization -> Memory -> Manage: delete saved memories (toggling Memory off does not erase existing ones), then disable Reference saved memories and Reference chat history.",
    url: "https://chatgpt.com/#settings/Personalization",
  },
  {
    category: "cloud",
    title: "Audit Connected Apps (GitHub, Drive, etc.)",
    detail:
      "Open chatgpt.com -> Settings -> Connected Apps and disconnect GitHub or other code connectors, then revoke OAuth/GitHub App tokens on GitHub.",
    url: "https://github.com/settings/applications",
  },
  {
    category: "cloud",
    title: "Delete affected chats and disable model training",
    detail:
      "Delete affected chats plus Settings -> Archived chats, and turn OFF Settings -> Data controls -> Improve the model for everyone.",
    url: "https://chatgpt.com/#settings/DataControls",
  },
];

export interface OpenAiTargetPaths {
  readonly codexConfig: string;
  readonly globalStateJson: string;
  readonly computerUseDir: string;
  readonly skysightDir: string;
  readonly skyCacheDir: string;
  readonly skyPlist: string;
  readonly chatGptApp: string;
  readonly codexAppSupportDir: string;
  readonly openaiCodexAppSupportDir: string;
  readonly openaiCodexCacheDir: string;
  readonly openaiCodexPlist: string;
}

export function resolveOpenAiPaths(homeDir: string): OpenAiTargetPaths {
  return {
    codexConfig: path.join(homeDir, ".codex", "config.toml"),
    globalStateJson: path.join(homeDir, ".codex", ".codex-global-state.json"),
    computerUseDir: path.join(homeDir, ".codex", "computer-use"),
    skysightDir: path.join(homeDir, ".codex", "memories", "extensions", "skysight"),
    skyCacheDir: path.join(homeDir, "Library", "Caches", "com.openai.sky.CUAService"),
    skyPlist: path.join(homeDir, "Library", "Preferences", "com.openai.sky.CUAService.plist"),
    chatGptApp: "/Applications/ChatGPT.app",
    codexAppSupportDir: path.join(homeDir, "Library", "Application Support", "Codex"),
    openaiCodexAppSupportDir: path.join(homeDir, "Library", "Application Support", "com.openai.codex"),
    openaiCodexCacheDir: path.join(homeDir, "Library", "Caches", "com.openai.codex"),
    openaiCodexPlist: path.join(homeDir, "Library", "Preferences", "com.openai.codex.plist"),
  };
}
