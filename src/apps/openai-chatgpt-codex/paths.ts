import path from "node:path";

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
