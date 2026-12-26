import type {
  CleanAction,
  CleanOptions,
  Finding,
  ProcessEntry,
  SystemSnapshot,
  UnsnitchRule,
} from "../../types.js";
import { hardenClaudeSettingsJson, hardenClaudeStateJson } from "./hardening.js";
import { CLAUDE_CODE_SLUG, CLAUDE_MANUAL_STEPS, claudeCodeProfile } from "./meta.js";
import { resolveClaudeCodePaths } from "./paths.js";

function classifyClaudeProcess(
  proc: ProcessEntry,
): "remote-daemon" | "chrome-host" | "claude-desktop" | undefined {
  const cmd = proc.command;
  if (cmd.includes("/Applications/Claude.app/")) {
    return "claude-desktop";
  }
  if (/\bclaude\b/.test(cmd) && cmd.includes("--chrome-native-host")) {
    return "chrome-host";
  }
  if (
    /\bclaude\b/.test(cmd) &&
    (cmd.includes("--remote-control") ||
      /\bclaude\s+(?:daemon|gateway|remote-control)\b/.test(cmd))
  ) {
    return "remote-daemon";
  }
  return undefined;
}

export const claudeCodeRule: UnsnitchRule = {
  id: CLAUDE_CODE_SLUG,
  app: claudeCodeProfile,

  inspectPaths(homeDir: string): readonly string[] {
    const p = resolveClaudeCodePaths(homeDir);
    return [
      p.settingsJson,
      p.stateJson,
      p.telemetryDir,
      p.feedbackDir,
      p.chromeDir,
      p.chromeNativeManifest,
      p.daemonDir,
      p.daemonLog,
      p.daemonAuthStatus,
      p.daemonAuthCooldown,
      p.claudeApp,
      p.claudeAppSupportDir,
      p.claudeLogsDir,
    ];
  },

  readContentPaths(homeDir: string): readonly string[] {
    const p = resolveClaudeCodePaths(homeDir);
    return [p.settingsJson, p.stateJson];
  },

  evaluate(snapshot: SystemSnapshot, options: CleanOptions) {
    const p = resolveClaudeCodePaths(snapshot.homeDir);
    const findings: Finding[] = [];
    const actions: CleanAction[] = [];

    const remoteProcs: ProcessEntry[] = [];
    const chromeProcs: ProcessEntry[] = [];
    const desktopProcs: ProcessEntry[] = [];

    for (const proc of snapshot.processes) {
      const kind = classifyClaudeProcess(proc);
      if (kind === "remote-daemon") remoteProcs.push(proc);
      else if (kind === "chrome-host") chromeProcs.push(proc);
      else if (kind === "claude-desktop") desktopProcs.push(proc);
    }

    if (remoteProcs.length > 0) {
      findings.push({
        id: "claude-remote-daemon-running",
        rule: CLAUDE_CODE_SLUG,
        severity: "critical",
        title: `Active Claude Remote Control / daemon process (${remoteProcs.length})`,
        detail:
          "A Claude Code remote-control, daemon, or gateway process is running (interactive CLI sessions are left untouched).",
        evidence: remoteProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of remoteProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop Claude remote-control/daemon process",
          command: proc.command,
        });
      }
    }

    if (chromeProcs.length > 0) {
      findings.push({
        id: "claude-chrome-native-host-running",
        rule: CLAUDE_CODE_SLUG,
        severity: "high",
        title: `Persistent Claude Chrome native messaging host running (${chromeProcs.length})`,
        detail:
          "claude --chrome-native-host stays resident in the background bridging the Chrome extension to your local claude binary.",
        evidence: chromeProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of chromeProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop claude --chrome-native-host",
          command: proc.command,
        });
      }
    }

    if (desktopProcs.length > 0 && options.uninstallDesktop) {
      findings.push({
        id: "claude-desktop-running",
        rule: CLAUDE_CODE_SLUG,
        severity: "high",
        title: `Claude.app desktop processes running (${desktopProcs.length})`,
        detail: "Claude Desktop is currently running.",
        evidence: desktopProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of desktopProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop Claude.app process",
          command: proc.command,
        });
      }
    }

    // Check ~/.claude/settings.json privacy opt-out env vars.
    const settingsEntry = snapshot.files[p.settingsJson];
    if (settingsEntry?.exists && typeof settingsEntry.content === "string") {
      const res = hardenClaudeSettingsJson(settingsEntry.content);
      if (res.changed) {
        findings.push({
          id: "claude-telemetry-not-hardened",
          rule: CLAUDE_CODE_SLUG,
          severity: "high",
          title: `Claude Code telemetry and non-essential traffic not disabled in ~/.claude/settings.json (${res.missingLabels.length} env vars)`,
          detail:
            "Claude Code sends first-party telemetry, error reports, surveys, and GrowthBook traffic until explicitly disabled via env vars in ~/.claude/settings.json.",
          evidence: res.missingLabels,
          cleanable: true,
        });
        if (options.hardenConfig) {
          actions.push({
            kind: "rewrite-file",
            path: p.settingsJson,
            label: "Harden telemetry opt-out env vars in ~/.claude/settings.json",
            before: settingsEntry.content,
            after: res.hardened,
            removedSummary: res.missingLabels.map((item) => `set: ${item}`),
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    // Check ~/.claude.json claudeInChromeDefaultEnabled.
    const stateEntry = snapshot.files[p.stateJson];
    const chromeArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      {
        path: p.chromeNativeManifest,
        label: "Remove Chrome NativeMessagingHosts com.anthropic.claude_code_browser_extension.json",
      },
      { path: p.chromeDir, label: "Remove ~/.claude/chrome native host wrapper" },
    ];
    const existingChrome = chromeArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    const stateHarden =
      stateEntry?.exists && typeof stateEntry.content === "string"
        ? hardenClaudeStateJson(stateEntry.content)
        : { changed: false, hardened: "", findings: [] as readonly string[] };

    if (existingChrome.length > 0 || stateHarden.changed) {
      findings.push({
        id: "claude-chrome-bridge-installed",
        rule: CLAUDE_CODE_SLUG,
        severity: "high",
        title: `Claude in Chrome native host bridge configured (${existingChrome.length + stateHarden.findings.length})`,
        detail:
          "Chrome native messaging manifest and ~/.claude/chrome allow the browser extension to invoke your local claude binary directly.",
        evidence: [...existingChrome.map((i) => i.path), ...stateHarden.findings],
        cleanable: true,
      });
      for (const item of existingChrome) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: true,
        });
      }
      if (stateHarden.changed && options.hardenConfig && stateEntry?.content) {
        actions.push({
          kind: "rewrite-file",
          path: p.stateJson,
          label: "Disable claudeInChromeDefaultEnabled in ~/.claude.json",
          before: stateEntry.content,
          after: stateHarden.hardened,
          removedSummary: stateHarden.findings.map((item) => `set: ${item}`),
          backup: true,
          mode: 0o600,
        });
      }
    }

    // Queued telemetry, feedback, and daemon state.
    const localArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.telemetryDir, label: "Remove queued ~/.claude/telemetry events" },
      { path: p.feedbackDir, label: "Remove ~/.claude/feedback" },
      { path: p.daemonDir, label: "Remove ~/.claude/daemon state and control.key" },
      { path: p.daemonLog, label: "Remove ~/.claude/daemon.log" },
      { path: p.daemonAuthStatus, label: "Remove ~/.claude/daemon-auth-status.json" },
      { path: p.daemonAuthCooldown, label: "Remove ~/.claude/daemon-auth-cooldown" },
    ];
    const existingLocal = localArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    if (existingLocal.length > 0) {
      findings.push({
        id: "claude-telemetry-and-daemon-artifacts",
        rule: CLAUDE_CODE_SLUG,
        severity: "medium",
        title: `Claude Code queued telemetry, feedback, and daemon state on disk (${existingLocal.length})`,
        detail:
          "Queued 1p telemetry batches, daemon control keys/logs, and feedback artifacts remain under ~/.claude/.",
        evidence: existingLocal.map((item) => item.path),
        cleanable: true,
      });
      for (const item of existingLocal) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: true,
        });
      }
    }

    // Optional Claude Desktop uninstall.
    const desktopArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.claudeApp, label: "Uninstall /Applications/Claude.app" },
      { path: p.claudeAppSupportDir, label: "Remove ~/Library/Application Support/Claude" },
      { path: p.claudeLogsDir, label: "Remove ~/Library/Logs/Claude" },
    ];
    const existingDesktop = desktopArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    if (existingDesktop.length > 0) {
      findings.push({
        id: "claude-desktop-installed",
        rule: CLAUDE_CODE_SLUG,
        severity: "info",
        title: `Claude Desktop app and local profile installed (${existingDesktop.length} paths)`,
        detail:
          "Pass --uninstall-desktop to remove Claude.app and its Desktop profile without touching Claude Code CLI.",
        evidence: existingDesktop.map((item) => item.path),
        cleanable: true,
        requiresDesktopUninstall: true,
      });
      if (options.uninstallDesktop) {
        for (const item of existingDesktop) {
          actions.push({
            kind: "remove-path",
            path: item.path,
            label: item.label,
            recursive: true,
          });
        }
      }
    }

    return {
      findings,
      actions,
      manualSteps: CLAUDE_MANUAL_STEPS,
    };
  },
};
