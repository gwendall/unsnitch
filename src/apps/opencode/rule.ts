import type {
  CleanAction,
  CleanOptions,
  Finding,
  ProcessEntry,
  SystemSnapshot,
  UnsnitchRule,
} from "../../types.js";
import {
  detectAutoShareInJsonc,
  hardenOpenCodeConfigJson,
  hardenOpenCodeServiceJson,
} from "./hardening.js";
import { OPENCODE_MANUAL_STEPS, OPENCODE_SLUG, opencodeProfile } from "./meta.js";
import { resolveOpenCodePaths } from "./paths.js";

function isOpenCodeBackgroundServer(proc: ProcessEntry): boolean {
  const cmd = proc.command;
  if (!/\bopencode\b/.test(cmd)) return false;
  return /\bopencode\s+serve\b/.test(cmd) || cmd.includes("--service");
}

export const opencodeRule: UnsnitchRule = {
  id: OPENCODE_SLUG,
  app: opencodeProfile,

  inspectPaths(homeDir: string): readonly string[] {
    const p = resolveOpenCodePaths(homeDir);
    return [
      p.configJson,
      p.configJsonc,
      p.serviceConfigJson,
      p.serviceStateJson,
      p.authJson,
      p.tunnelDataDir,
      p.tunnelStateDir,
    ];
  },

  readContentPaths(homeDir: string): readonly string[] {
    const p = resolveOpenCodePaths(homeDir);
    return [p.configJson, p.configJsonc, p.serviceConfigJson];
  },

  evaluate(snapshot: SystemSnapshot, options: CleanOptions) {
    const p = resolveOpenCodePaths(snapshot.homeDir);
    const findings: Finding[] = [];
    const actions: CleanAction[] = [];

    // 1. Background `opencode serve` / `--service` daemons (never touch interactive TUI/CLI).
    const serverProcs = snapshot.processes.filter(isOpenCodeBackgroundServer);
    if (serverProcs.length > 0) {
      findings.push({
        id: "opencode-background-server-running",
        rule: OPENCODE_SLUG,
        severity: "high",
        title: `OpenCode background API server running (${serverProcs.length})`,
        detail:
          "An `opencode serve` or `--service` background daemon is active (interactive OpenCode CLI/TUI sessions are never touched).",
        evidence: serverProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of serverProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop OpenCode background API server",
          command: proc.command,
        });
      }
    }

    // 2. Check ~/.config/opencode/service.json for opt-in remote tunnel / 0.0.0.0 / wildcard CORS.
    const serviceCfgEntry = snapshot.files[p.serviceConfigJson];
    if (serviceCfgEntry?.exists && typeof serviceCfgEntry.content === "string") {
      const res = hardenOpenCodeServiceJson(serviceCfgEntry.content);
      if (res.changed) {
        findings.push({
          id: "opencode-remote-service-exposed",
          rule: OPENCODE_SLUG,
          severity: "critical",
          title: `OpenCode service.json exposes remote OpenTunnel or non-loopback network (${res.findings.length})`,
          detail:
            "~/.config/opencode/service.json has OpenTunnel remote access, non-loopback bind host, or wildcard CORS enabled.",
          evidence: res.findings,
          cleanable: true,
        });
        if (options.hardenConfig) {
          actions.push({
            kind: "rewrite-file",
            path: p.serviceConfigJson,
            label: "Disable remote exposure in ~/.config/opencode/service.json",
            before: serviceCfgEntry.content,
            after: res.hardened,
            removedSummary: res.findings.map((item) => `set: ${item}`),
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    // 3. OpenTunnel stored certificates/keys on disk (only present if user paired remotely).
    const tunnelPaths = [
      { path: p.tunnelDataDir, label: "Remove ~/.local/share/opencode/tunnels OpenTunnel identity" },
      { path: p.tunnelStateDir, label: "Remove ~/.local/state/opencode/tunnels OpenTunnel state" },
    ].filter((item) => snapshot.files[item.path]?.exists);
    if (tunnelPaths.length > 0) {
      findings.push({
        id: "opencode-tunnel-identity-present",
        rule: OPENCODE_SLUG,
        severity: "high",
        title: `OpenCode OpenTunnel identity files on disk (${tunnelPaths.length})`,
        detail:
          "Stored OpenTunnel TLS certificates/tokens allow re-establishing an internet relay to opentunnel.xyz.",
        evidence: tunnelPaths.map((item) => item.path),
        cleanable: true,
      });
      for (const item of tunnelPaths) {
        actions.push({
          kind: "remove-path",
          path: item.path,
          label: item.label,
          recursive: true,
        });
      }
    }

    // 4. Check opencode.json / opencode.jsonc for opt-in auto-sharing.
    const cfgJsonEntry = snapshot.files[p.configJson];
    if (cfgJsonEntry?.exists && typeof cfgJsonEntry.content === "string") {
      const res = hardenOpenCodeConfigJson(cfgJsonEntry.content);
      if (res.changed) {
        findings.push({
          id: "opencode-autoshare-enabled",
          rule: OPENCODE_SLUG,
          severity: "medium",
          title: `OpenCode automatic session sharing enabled in opencode.json (${res.findings.length})`,
          detail:
            "share: \"auto\" or autoshare: true publishes sessions automatically instead of keeping them local.",
          evidence: res.findings,
          cleanable: true,
        });
        if (options.hardenConfig) {
          actions.push({
            kind: "rewrite-file",
            path: p.configJson,
            label: "Disable automatic session sharing in ~/.config/opencode/opencode.json",
            before: cfgJsonEntry.content,
            after: res.hardened,
            removedSummary: res.findings.map((item) => `set: ${item}`),
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    const cfgJsoncEntry = snapshot.files[p.configJsonc];
    if (cfgJsoncEntry?.exists && typeof cfgJsoncEntry.content === "string") {
      const jsoncHits = detectAutoShareInJsonc(cfgJsoncEntry.content);
      if (jsoncHits.length > 0) {
        findings.push({
          id: "opencode-autoshare-jsonc",
          rule: OPENCODE_SLUG,
          severity: "medium",
          title: "OpenCode automatic session sharing enabled in opencode.jsonc",
          detail:
            "Edit ~/.config/opencode/opencode.jsonc to set \"share\": \"disabled\" (JSONC comments are preserved by manual edit).",
          evidence: jsoncHits,
          cleanable: false,
        });
      }
    }

    // 5. Verify auth.json permissions are not overly permissive (default v2.2.6 uses 0600).
    const authEntry = snapshot.files[p.authJson];
    if (authEntry?.exists && typeof authEntry.mode === "number" && (authEntry.mode & 0o077) !== 0) {
      findings.push({
        id: "opencode-auth-permissive-mode",
        rule: OPENCODE_SLUG,
        severity: "medium",
        title: `OpenCode auth.json has permissive mode 0${authEntry.mode.toString(8)}`,
        detail:
          "~/.local/share/opencode/auth.json should be mode 0600. Run `chmod 600 ~/.local/share/opencode/auth.json`.",
        evidence: [`${p.authJson} (mode 0${authEntry.mode.toString(8)})`],
        cleanable: false,
      });
    }

    return {
      findings,
      actions,
      manualSteps: OPENCODE_MANUAL_STEPS,
    };
  },
};
