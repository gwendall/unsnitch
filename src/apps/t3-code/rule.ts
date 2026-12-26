import type {
  CleanAction,
  CleanOptions,
  Finding,
  ProcessEntry,
  SystemSnapshot,
  UnsnitchRule,
} from "../../types.js";
import { hardenT3SettingsJson } from "./hardening.js";
import { T3_CODE_SLUG, T3_MANUAL_STEPS, t3CodeProfile } from "./meta.js";
import { resolveT3CodePaths } from "./paths.js";

function classifyT3Process(proc: ProcessEntry): "t3-tunnel" | "t3-desktop" | undefined {
  const cmd = proc.command;
  if (
    cmd.includes("cloudflared") &&
    (cmd.includes("t3code") || cmd.includes(".t3/") || cmd.includes("t3.codes"))
  ) {
    return "t3-tunnel";
  }
  if (
    cmd.includes("/Applications/T3 Code (Beta).app/") ||
    cmd.includes("/Applications/T3 Code.app/")
  ) {
    return "t3-desktop";
  }
  return undefined;
}

function formatMb(sizeBytes: number | undefined): string {
  if (typeof sizeBytes !== "number" || sizeBytes < 1024 * 1024) {
    return "";
  }
  return ` (${Math.round(sizeBytes / (1024 * 1024))} MB)`;
}

export const t3CodeRule: UnsnitchRule = {
  id: T3_CODE_SLUG,
  app: t3CodeProfile,

  inspectPaths(homeDir: string): readonly string[] {
    const p = resolveT3CodePaths(homeDir);
    return [
      p.settingsJson,
      p.clerkTokensJson,
      p.cloudLinkKeyPair,
      p.anonymousId,
      p.usageHostId,
      p.usageScanCache,
      p.usageAntigravityCache,
      p.logsDir,
      p.desktopAppBeta,
      p.desktopAppStable,
      p.appSupportV2,
      p.appSupportRecovery,
      p.cacheDir,
      p.updaterCacheDir,
      p.shipItCacheDir,
      p.plist,
    ];
  },

  readContentPaths(homeDir: string): readonly string[] {
    const p = resolveT3CodePaths(homeDir);
    return [p.settingsJson];
  },

  evaluate(snapshot: SystemSnapshot, options: CleanOptions) {
    const p = resolveT3CodePaths(snapshot.homeDir);
    const findings: Finding[] = [];
    const actions: CleanAction[] = [];

    const tunnelProcs: ProcessEntry[] = [];
    const desktopProcs: ProcessEntry[] = [];
    for (const proc of snapshot.processes) {
      const kind = classifyT3Process(proc);
      if (kind === "t3-tunnel") tunnelProcs.push(proc);
      else if (kind === "t3-desktop") desktopProcs.push(proc);
    }

    if (tunnelProcs.length > 0) {
      findings.push({
        id: "t3-cloud-tunnel-running",
        rule: T3_CODE_SLUG,
        severity: "critical",
        title: `Active T3 Code Cloudflare tunnel process (${tunnelProcs.length})`,
        detail:
          "A cloudflared relay tunnel linked to T3 Code is running and forwarding remote traffic to this machine.",
        evidence: tunnelProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of tunnelProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop T3 Code cloudflared tunnel",
          command: proc.command,
        });
      }
    }

    if (desktopProcs.length > 0 && options.uninstallDesktop) {
      findings.push({
        id: "t3-desktop-running",
        rule: T3_CODE_SLUG,
        severity: "high",
        title: `T3 Code desktop processes running (${desktopProcs.length})`,
        detail: "T3 Code desktop app is currently running.",
        evidence: desktopProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of desktopProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop T3 Code desktop process",
          command: proc.command,
        });
      }
    }

    // Check ~/.t3/userdata/settings.json exposure defaults and usageAccess.
    const settingsEntry = snapshot.files[p.settingsJson];
    if (settingsEntry?.exists && typeof settingsEntry.content === "string") {
      const res = hardenT3SettingsJson(settingsEntry.content);
      if (res.changed) {
        findings.push({
          id: "t3-settings-not-hardened",
          rule: T3_CODE_SLUG,
          severity: "high",
          title: `T3 Code exposure defaults or cross-provider usage access enabled (${res.findings.length})`,
          detail:
            "T3 Code defaults enablePreviewTunnel and enableAgentBrowserAccess to true, leaves requireConnectDeviceApproval false, and/or allows cross-provider usage scraping.",
          evidence: res.findings,
          cleanable: true,
        });
        if (options.hardenConfig) {
          actions.push({
            kind: "rewrite-file",
            path: p.settingsJson,
            label: "Harden ~/.t3/userdata/settings.json lockdown flags",
            before: settingsEntry.content,
            after: res.hardened,
            removedSummary: res.findings.map((item) => `set: ${item}`),
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    // Check Clerk JWT token file (often 0666) and Cloud Link Ed25519 key pair.
    const cloudAuthArtifacts: { readonly path: string; readonly label: string; readonly evidence: string }[] = [];
    const clerkEntry = snapshot.files[p.clerkTokensJson];
    if (clerkEntry?.exists) {
      const modeStr =
        typeof clerkEntry.mode === "number"
          ? ` (mode 0${clerkEntry.mode.toString(8)}${(clerkEntry.mode & 0o077) !== 0 ? " - permissive" : ""})`
          : "";
      cloudAuthArtifacts.push({
        path: p.clerkTokensJson,
        label: "Remove ~/.t3/userdata/clerk-tokens.json",
        evidence: `${p.clerkTokensJson}${modeStr}`,
      });
    }
    if (snapshot.files[p.cloudLinkKeyPair]?.exists) {
      cloudAuthArtifacts.push({
        path: p.cloudLinkKeyPair,
        label: "Remove ~/.t3/userdata/secrets/cloud-link-ed25519-key-pair.bin",
        evidence: p.cloudLinkKeyPair,
      });
    }
    if (cloudAuthArtifacts.length > 0) {
      findings.push({
        id: "t3-cloud-link-credentials",
        rule: T3_CODE_SLUG,
        severity: "high",
        title: `T3 Connect auth token and Cloud Link Ed25519 key pair on disk (${cloudAuthArtifacts.length})`,
        detail:
          "clerk-tokens.json (observed with 0666 permissions) and cloud-link-ed25519-key-pair.bin authenticate T3 Connect / Cloud Link remote sessions.",
        evidence: cloudAuthArtifacts.map((item) => item.evidence),
        cleanable: true,
      });
      for (const item of cloudAuthArtifacts) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: false,
        });
      }
    }

    // Cross-provider usage scraping caches.
    const scrapeTargets: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.usageScanCache, label: "Remove cross-provider usage-scan-cache-v18.json" },
      { path: p.usageAntigravityCache, label: "Remove usage-antigravity-cache-v1.json" },
      { path: p.usageHostId, label: "Remove ~/.t3/usage-host-id" },
    ];
    const existingScrape = scrapeTargets.filter((item) => snapshot.files[item.path]?.exists);
    if (existingScrape.length > 0) {
      findings.push({
        id: "t3-cross-provider-usage-caches",
        rule: T3_CODE_SLUG,
        severity: "high",
        title: `T3 Code cross-provider AI session scraping caches on disk (${existingScrape.length})`,
        detail:
          "T3 Code indexed session histories from other local AI tools (Codex, Claude Code, Antigravity) into large usage caches under ~/.t3/.",
        evidence: existingScrape.map(
          (item) => `${item.path}${formatMb(snapshot.files[item.path]?.sizeBytes)}`,
        ),
        cleanable: true,
      });
      for (const item of existingScrape) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: false,
        });
      }
    }

    // Anonymous telemetry ID and rotated NDJSON trace logs.
    const traceTargets: readonly { readonly path: string; readonly label: string; readonly recursive: boolean }[] = [
      { path: p.anonymousId, label: "Remove ~/.t3/userdata/anonymous-id", recursive: false },
      { path: p.logsDir, label: "Remove ~/.t3/userdata/logs trace logs", recursive: true },
    ];
    const existingTrace = traceTargets.filter((item) => snapshot.files[item.path]?.exists);
    if (existingTrace.length > 0) {
      findings.push({
        id: "t3-telemetry-id-and-trace-logs",
        rule: T3_CODE_SLUG,
        severity: "medium",
        title: `T3 Code telemetry identifier and local NDJSON trace logs (${existingTrace.length})`,
        detail:
          "Persistent anonymous-id and verbose desktop/server NDJSON trace logs remain under ~/.t3/userdata/.",
        evidence: existingTrace.map((item) => item.path),
        cleanable: true,
      });
      for (const item of existingTrace) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: item.recursive,
        });
      }
    }

    // Optional T3 Code desktop app and Electron profile removal.
    const desktopTargets: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.desktopAppBeta, label: "Uninstall /Applications/T3 Code (Beta).app" },
      { path: p.desktopAppStable, label: "Uninstall /Applications/T3 Code.app" },
      { path: p.appSupportV2, label: "Remove ~/Library/Application Support/t3code-v2" },
      {
        path: p.appSupportRecovery,
        label: "Remove ~/Library/Application Support/t3code-backend-recovery",
      },
      { path: p.cacheDir, label: "Remove ~/Library/Caches/com.t3tools.t3code" },
      { path: p.updaterCacheDir, label: "Remove ~/Library/Caches/t3code-updater" },
      { path: p.shipItCacheDir, label: "Remove ~/Library/Caches/com.t3tools.t3code.ShipIt" },
      { path: p.plist, label: "Remove ~/Library/Preferences/com.t3tools.t3code.plist" },
    ];
    const existingDesktop = desktopTargets.filter((item) => snapshot.files[item.path]?.exists);
    if (existingDesktop.length > 0) {
      findings.push({
        id: "t3-desktop-installed",
        rule: T3_CODE_SLUG,
        severity: "info",
        title: `T3 Code desktop bundle and Electron profile installed (${existingDesktop.length} paths)`,
        detail:
          "Pass --uninstall-desktop to remove T3 Code.app and its Electron caches while preserving ~/.t3/userdata/statev2.sqlite.",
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
      manualSteps: T3_MANUAL_STEPS,
    };
  },
};
