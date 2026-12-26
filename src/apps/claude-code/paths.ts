import path from "node:path";

export interface ClaudeCodeTargetPaths {
  readonly claudeDir: string;
  readonly settingsJson: string;
  readonly stateJson: string;
  readonly telemetryDir: string;
  readonly feedbackDir: string;
  readonly chromeDir: string;
  readonly chromeNativeManifest: string;
  readonly daemonDir: string;
  readonly daemonLog: string;
  readonly daemonAuthStatus: string;
  readonly daemonAuthCooldown: string;
  readonly claudeApp: string;
  readonly claudeAppSupportDir: string;
  readonly claudeLogsDir: string;
}

export function resolveClaudeCodePaths(homeDir: string): ClaudeCodeTargetPaths {
  const claudeDir = path.join(homeDir, ".claude");
  return {
    claudeDir,
    settingsJson: path.join(claudeDir, "settings.json"),
    stateJson: path.join(homeDir, ".claude.json"),
    telemetryDir: path.join(claudeDir, "telemetry"),
    feedbackDir: path.join(claudeDir, "feedback"),
    chromeDir: path.join(claudeDir, "chrome"),
    chromeNativeManifest: path.join(
      homeDir,
      "Library",
      "Application Support",
      "Google",
      "Chrome",
      "NativeMessagingHosts",
      "com.anthropic.claude_code_browser_extension.json",
    ),
    daemonDir: path.join(claudeDir, "daemon"),
    daemonLog: path.join(claudeDir, "daemon.log"),
    daemonAuthStatus: path.join(claudeDir, "daemon-auth-status.json"),
    daemonAuthCooldown: path.join(claudeDir, "daemon-auth-cooldown"),
    claudeApp: "/Applications/Claude.app",
    claudeAppSupportDir: path.join(homeDir, "Library", "Application Support", "Claude"),
    claudeLogsDir: path.join(homeDir, "Library", "Logs", "Claude"),
  };
}
