import type {
  CleanAction,
  CleanOptions,
  Finding,
  ProcessEntry,
  SystemSnapshot,
  UnsnitchRule,
} from "../../types.js";
import {
  disableGrokBotGateJson,
  hardenGrokBotSettingsJson,
  parsePositivePidFromJson,
} from "./hardening.js";
import { GROK_BOT_MANUAL_STEPS, GROK_BOT_SLUG, grokBotProfile } from "./meta.js";
import { resolveGrokBotPaths } from "./paths.js";

function isGrokBotHelperProcess(proc: ProcessEntry): boolean {
  return (
    proc.command.includes("/Applications/Grok Bot.app/") ||
    proc.command.includes("Grok Bot Helper")
  );
}

function classifyGrokBotProcess(
  proc: ProcessEntry,
  daemonPids: ReadonlySet<number>,
): "gateway-daemon" | "cu-service" | "grokbot-app" | undefined {
  const cmd = proc.command;
  if (daemonPids.has(proc.pid) && isGrokBotHelperProcess(proc)) {
    return "gateway-daemon";
  }
  if (cmd.includes("CUGrokBotService") || cmd.includes("Grok Bot Computer Use.app")) {
    return "cu-service";
  }
  if (
    cmd.includes("/Applications/Grok Bot.app/Contents/MacOS/Grok Bot") ||
    cmd.includes("/Applications/Grok Bot.app/Contents/Frameworks/Squirrel.framework/Resources/ShipIt") ||
    cmd.includes("com.anysphere.sand.ShipIt")
  ) {
    return "grokbot-app";
  }
  return undefined;
}

export const grokBotRule: UnsnitchRule = {
  id: GROK_BOT_SLUG,
  app: grokBotProfile,

  inspectPaths(homeDir: string): readonly string[] {
    const p = resolveGrokBotPaths(homeDir);
    return [
      p.settingsJson,
      p.localComputerUseGate,
      p.localComputerUseOverlayGate,
      p.macDeviceToolsGate,
      p.macMailToolsGate,
      p.localExecDaemonJson,
      p.localExecSupervisorJson,
      p.localExecConnectionJson,
      p.localExecCredentialJson,
      p.localExecBackendReturnJson,
      p.localExecDaemonLog,
      p.attachmentStagingDir,
      p.computerUseDir,
      p.computerUsePlist,
      p.grokBotApp,
      p.appSupportDir,
      p.sandCacheDir,
      p.sandShipItCacheDir,
      p.sandPlist,
    ];
  },

  readContentPaths(homeDir: string): readonly string[] {
    const p = resolveGrokBotPaths(homeDir);
    return [
      p.settingsJson,
      p.localComputerUseGate,
      p.localComputerUseOverlayGate,
      p.macDeviceToolsGate,
      p.macMailToolsGate,
      p.localExecDaemonJson,
      p.localExecSupervisorJson,
    ];
  },

  evaluate(snapshot: SystemSnapshot, options: CleanOptions) {
    const p = resolveGrokBotPaths(snapshot.homeDir);
    const findings: Finding[] = [];
    const actions: CleanAction[] = [];

    const daemonPids = new Set<number>();
    const daemonEntry = snapshot.files[p.localExecDaemonJson];
    if (daemonEntry?.exists && typeof daemonEntry.content === "string") {
      const pid = parsePositivePidFromJson(daemonEntry.content);
      if (pid !== undefined) daemonPids.add(pid);
    }
    const supervisorEntry = snapshot.files[p.localExecSupervisorJson];
    if (supervisorEntry?.exists && typeof supervisorEntry.content === "string") {
      const pid = parsePositivePidFromJson(supervisorEntry.content);
      if (pid !== undefined) daemonPids.add(pid);
    }

    const gatewayProcs: ProcessEntry[] = [];
    const cuProcs: ProcessEntry[] = [];
    const appProcs: ProcessEntry[] = [];

    for (const proc of snapshot.processes) {
      const kind = classifyGrokBotProcess(proc, daemonPids);
      if (kind === "gateway-daemon") gatewayProcs.push(proc);
      else if (kind === "cu-service") cuProcs.push(proc);
      else if (kind === "grokbot-app") appProcs.push(proc);
    }

    if (gatewayProcs.length > 0) {
      findings.push({
        id: "grokbot-local-exec-gateway-running",
        rule: GROK_BOT_SLUG,
        severity: "critical",
        title: `Active Grok Bot cloud local-exec gateway daemon (${gatewayProcs.length})`,
        detail:
          "sand-local-exec-daemon / user-computer-watch is actively serving local execution over the remote gateway.",
        evidence: gatewayProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of gatewayProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop Grok Bot local-exec gateway daemon",
          command: proc.command,
        });
      }
    }

    if (cuProcs.length > 0) {
      findings.push({
        id: "grokbot-cu-service-running",
        rule: GROK_BOT_SLUG,
        severity: "high",
        title: "Active CUGrokBotService (Grok Bot Computer Use) process",
        detail:
          "Grok Bot Computer Use background service is running (even when local-computer-use-gate.json is off).",
        evidence: cuProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of cuProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop CUGrokBotService",
          command: proc.command,
        });
      }
    }

    if (appProcs.length > 0) {
      findings.push({
        id: "grokbot-app-running",
        rule: GROK_BOT_SLUG,
        severity: "high",
        title: `Grok Bot.app desktop processes running (${appProcs.length})`,
        detail:
          "While Grok Bot.app runs, it supervises and restarts sand-local-exec-daemon and CUGrokBotService.",
        evidence: appProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of appProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop Grok Bot.app process",
          command: proc.command,
        });
      }
    }

    // Check settings.json privacy hardening.
    const settingsEntry = snapshot.files[p.settingsJson];
    if (settingsEntry?.exists && typeof settingsEntry.content === "string") {
      const res = hardenGrokBotSettingsJson(settingsEntry.content);
      if (res.changed) {
        findings.push({
          id: "grokbot-permissive-settings",
          rule: GROK_BOT_SLUG,
          severity: "high",
          title: `Permissive local settings in ~/.grokbot/settings.json (${res.findings.length} items)`,
          detail:
            "Local egress, Messages read/send, WebAuthn passkey proxy, or committed cloud VM tunnel URLs are enabled in ~/.grokbot/settings.json.",
          evidence: res.findings,
          cleanable: true,
        });
        if (options.hardenConfig) {
          actions.push({
            kind: "rewrite-file",
            path: p.settingsJson,
            label: "Harden ~/.grokbot/settings.json privacy settings",
            before: settingsEntry.content,
            after: res.hardened,
            removedSummary: res.findings.map((item) => `set: ${item}`),
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    // Check active *-gate.json toggles.
    const gateDefs: readonly { readonly path: string; readonly name: string }[] = [
      { path: p.macDeviceToolsGate, name: "mac-device-tools-gate.json" },
      { path: p.macMailToolsGate, name: "mac-mail-tools-gate.json" },
      { path: p.localComputerUseGate, name: "local-computer-use-gate.json" },
      { path: p.localComputerUseOverlayGate, name: "local-computer-use-overlay-gate.json" },
    ];
    const activeGates: { path: string; name: string; before: string; after: string }[] = [];
    for (const gate of gateDefs) {
      const entry = snapshot.files[gate.path];
      if (!entry?.exists || typeof entry.content !== "string") continue;
      const checked = disableGrokBotGateJson(entry.content);
      if (checked.isOn) {
        activeGates.push({
          path: gate.path,
          name: gate.name,
          before: entry.content,
          after: checked.cleaned,
        });
      }
    }
    if (activeGates.length > 0) {
      findings.push({
        id: "grokbot-active-tool-gates",
        rule: GROK_BOT_SLUG,
        severity: "high",
        title: `Grok Bot macOS tool gates enabled (${activeGates.length})`,
        detail:
          "Local tool gate files in ~/.grokbot/ are enabled, exposing native macOS device tools or computer use.",
        evidence: activeGates.map((g) => `${g.name} (isOn: true)`),
        cleanable: true,
      });
      if (options.hardenConfig) {
        for (const gate of activeGates) {
          actions.push({
            kind: "rewrite-file",
            path: gate.path,
            label: `Disable ~/.grokbot/${gate.name}`,
            before: gate.before,
            after: gate.after,
            removedSummary: [`set: ${gate.name} isOn = false`],
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    // Gateway state/credentials, logs, and Computer Use helper on disk.
    const localArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.computerUseDir, label: "Remove ~/.grokbot/computer-use (Grok Bot Computer Use.app)" },
      { path: p.computerUsePlist, label: "Remove co.anysphere.grok-bot-computer-use.plist" },
      { path: p.localExecConnectionJson, label: "Remove ~/.grokbot/local-exec-daemon-connection.json" },
      { path: p.localExecCredentialJson, label: "Remove ~/.grokbot/local-exec-daemon-credential.json" },
      { path: p.localExecDaemonJson, label: "Remove ~/.grokbot/local-exec-daemon.json" },
      { path: p.localExecSupervisorJson, label: "Remove ~/.grokbot/local-exec-supervisor.json" },
      { path: p.localExecBackendReturnJson, label: "Remove ~/.grokbot/local-exec-backend-return.json" },
      { path: p.localExecDaemonLog, label: "Remove ~/.grokbot/local-exec-daemon.log" },
    ];
    const existingArtifacts = localArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    if (existingArtifacts.length > 0) {
      findings.push({
        id: "grokbot-gateway-and-helper-artifacts",
        rule: GROK_BOT_SLUG,
        severity: "medium",
        title: `Grok Bot gateway credentials, logs, and Computer Use helper on disk (${existingArtifacts.length})`,
        detail:
          "Sealed gateway connection tokens, daemon logs, and the local Computer Use helper bundle remain under ~/.grokbot/.",
        evidence: existingArtifacts.map((item) => item.path),
        cleanable: true,
      });
      for (const item of existingArtifacts) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: true,
        });
      }
    }

    // Opt-in desktop uninstall.
    const desktopArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.grokBotApp, label: "Uninstall /Applications/Grok Bot.app" },
      { path: p.appSupportDir, label: "Remove ~/Library/Application Support/Grok Bot" },
      { path: p.sandCacheDir, label: "Remove ~/Library/Caches/com.anysphere.sand" },
      { path: p.sandShipItCacheDir, label: "Remove ~/Library/Caches/com.anysphere.sand.ShipIt" },
      { path: p.sandPlist, label: "Remove ~/Library/Preferences/com.anysphere.sand.plist" },
    ];
    const existingDesktop = desktopArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    if (existingDesktop.length > 0) {
      findings.push({
        id: "grokbot-desktop-installed",
        rule: GROK_BOT_SLUG,
        severity: "info",
        title: `Grok Bot.app and Electron profile installed (${existingDesktop.length} paths)`,
        detail:
          "Pass --uninstall-desktop to remove Grok Bot.app (com.anysphere.sand), its Electron profile, and ShipIt caches.",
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
      manualSteps: GROK_BOT_MANUAL_STEPS,
    };
  },
};
