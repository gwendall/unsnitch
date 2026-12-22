import {
  cleanCodexGlobalStateJson,
  hardenCodexConfigToml,
} from "../../codex-hardening.js";
import { cleanCodexConfigToml, extractTrustedProjects } from "../../toml-cleaner.js";
import type {
  CleanAction,
  CleanOptions,
  Finding,
  ProcessEntry,
  SystemSnapshot,
  UnsnitchRule,
} from "../../types.js";
import {
  OPENAI_CHATGPT_CODEX_SLUG,
  OPENAI_MANUAL_STEPS,
  openaiChatGptCodexProfile,
} from "./meta.js";
import { resolveOpenAiPaths } from "./paths.js";

function classifyProcess(proc: ProcessEntry):
  | { readonly group: "exec-server" | "sky" | "node-repl" | "chatgpt-app"; readonly label: string }
  | undefined {
  const cmd = proc.command;
  if (
    cmd.includes("exec-server") &&
    (cmd.includes("codex-cloud-environments.chatgpt.com") || cmd.includes("/Applications/ChatGPT.app/"))
  ) {
    return { group: "exec-server", label: "ChatGPT cloud exec-server bridge" };
  }
  if (cmd.includes("SkyComputerUseService") || cmd.includes("Codex Computer Use.app")) {
    return { group: "sky", label: "SkyComputerUseService (Skydive helper)" };
  }
  if (cmd.includes("/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node_repl")) {
    return { group: "node-repl", label: "ChatGPT.app node_repl MCP helper" };
  }
  if (
    cmd.includes("/Applications/ChatGPT.app/Contents/MacOS/ChatGPT") ||
    cmd.includes("/Applications/ChatGPT.app/Contents/Resources/codex-cli/")
  ) {
    return { group: "chatgpt-app", label: "ChatGPT.app desktop process" };
  }
  return undefined;
}

function parseRemoteControlFlags(content: string): readonly string[] {
  try {
    const parsed = JSON.parse(content) as Record<string, unknown>;
    const hits: string[] = [];
    if (typeof parsed["electron-local-remote-control-installation-id"] === "string") {
      hits.push(`installation-id=${parsed["electron-local-remote-control-installation-id"]}`);
    }
    if (parsed["electron-remote-control-catalog-ready"] === true) {
      hits.push("electron-remote-control-catalog-ready=true");
    }
    for (const [key, value] of Object.entries(parsed)) {
      if (key.startsWith("electron-account-remote-preference:") && value === true) {
        hits.push(`${key}=true`);
      }
    }
    return hits;
  } catch {
    return [];
  }
}

export const openaiChatGptCodexRule: UnsnitchRule = {
  id: OPENAI_CHATGPT_CODEX_SLUG,
  app: openaiChatGptCodexProfile,

  inspectPaths(homeDir: string): readonly string[] {
    const p = resolveOpenAiPaths(homeDir);
    return [
      p.codexConfig,
      p.globalStateJson,
      p.computerUseDir,
      p.skysightDir,
      p.skyCacheDir,
      p.skyPlist,
      p.chatGptApp,
      p.codexAppSupportDir,
      p.openaiCodexAppSupportDir,
      p.openaiCodexCacheDir,
      p.openaiCodexPlist,
    ];
  },

  readContentPaths(homeDir: string): readonly string[] {
    const p = resolveOpenAiPaths(homeDir);
    return [p.codexConfig, p.globalStateJson];
  },

  evaluate(snapshot: SystemSnapshot, options: CleanOptions) {
    const p = resolveOpenAiPaths(snapshot.homeDir);
    const findings: Finding[] = [];
    const actions: CleanAction[] = [];

    const execServers: ProcessEntry[] = [];
    const skyProcs: ProcessEntry[] = [];
    const nodeReplProcs: ProcessEntry[] = [];
    const chatGptProcs: ProcessEntry[] = [];

    for (const proc of snapshot.processes) {
      const classified = classifyProcess(proc);
      if (!classified) continue;
      if (classified.group === "exec-server") execServers.push(proc);
      else if (classified.group === "sky") skyProcs.push(proc);
      else if (classified.group === "node-repl") nodeReplProcs.push(proc);
      else chatGptProcs.push(proc);
    }

    if (execServers.length > 0) {
      findings.push({
        id: "openai-remote-exec-server",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "critical",
        title: "Active ChatGPT cloud exec-server bridge",
        detail:
          "ChatGPT.app is running a persistent remote exec-server connected to OpenAI cloud, allowing mobile/web ChatGPT to query this local environment.",
        evidence: execServers.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of execServers) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop ChatGPT remote exec-server",
          command: proc.command,
        });
      }
    }

    if (skyProcs.length > 0) {
      findings.push({
        id: "openai-sky-service-running",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "high",
        title: "Active SkyComputerUseService process",
        detail: "The Skydive / Codex Computer Use background service is running.",
        evidence: skyProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of skyProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop SkyComputerUseService",
          command: proc.command,
        });
      }
    }

    if (nodeReplProcs.length > 0) {
      findings.push({
        id: "openai-node-repl-running",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "high",
        title: `Stray ChatGPT.app node_repl MCP helpers (${nodeReplProcs.length})`,
        detail:
          "Standalone Codex CLI sessions spawned ChatGPT.app's cua_node/node_repl helper because it was injected into ~/.codex/config.toml.",
        evidence: nodeReplProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of nodeReplProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop ChatGPT.app node_repl helper",
          command: proc.command,
        });
      }
    }

    if (chatGptProcs.length > 0) {
      findings.push({
        id: "openai-chatgpt-app-running",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "high",
        title: `ChatGPT.app desktop processes running (${chatGptProcs.length})`,
        detail:
          "While ChatGPT.app runs, it shares ~/.codex and will re-inject computer-use hooks and restart its remote bridge.",
        evidence: chatGptProcs.map((proc) => `pid ${proc.pid}: ${proc.command}`),
        cleanable: true,
      });
      for (const proc of chatGptProcs) {
        actions.push({
          kind: "stop-process",
          pid: proc.pid,
          label: "Stop ChatGPT.app desktop process",
          command: proc.command,
        });
      }
    }

    const configEntry = snapshot.files[p.codexConfig];
    if (configEntry?.exists && typeof configEntry.content === "string") {
      const stripResult = cleanCodexConfigToml(configEntry.content);
      const hardenResult = options.hardenConfig
        ? hardenCodexConfigToml(stripResult.cleaned)
        : { changed: false, hardened: stripResult.cleaned, missingLabels: [], appliedLabels: [] };

      if (stripResult.changed) {
        findings.push({
          id: "openai-codex-config-injections",
          rule: OPENAI_CHATGPT_CODEX_SLUG,
          severity: "high",
          title: `ChatGPT.app / Skydive injections in ~/.codex/config.toml (${stripResult.removedItems.length} items)`,
          detail:
            "ChatGPT.app injected SkyComputerUseClient notify hooks, computer-use plugins, and node_repl MCP config into ~/.codex/config.toml (affecting CLI sessions too).",
          evidence: stripResult.removedItems,
          cleanable: true,
        });
      }

      if (hardenResult.changed) {
        findings.push({
          id: "openai-codex-privacy-defaults",
          rule: OPENAI_CHATGPT_CODEX_SLUG,
          severity: "medium",
          title: `Codex CLI privacy defaults not hardened in ~/.codex/config.toml (${hardenResult.missingLabels.length} settings)`,
          detail:
            "Codex CLI defaults to analytics, feedback, computer_use (which recreates Codex Computer Use.app), and external_agent_memory_import enabled until explicitly disabled in config.toml.",
          evidence: hardenResult.missingLabels,
          cleanable: true,
        });
      }

      if (stripResult.changed || hardenResult.changed) {
        const summary = [
          ...stripResult.removedItems.map((item) => `remove: ${item}`),
          ...hardenResult.appliedLabels.map((item) => `set: ${item}`),
        ];
        const label =
          stripResult.changed && hardenResult.changed
            ? "Clean ChatGPT.app injections and harden Codex CLI privacy in ~/.codex/config.toml"
            : stripResult.changed
              ? "Clean injected ChatGPT.app / Skydive blocks from ~/.codex/config.toml"
              : "Harden Codex CLI privacy defaults in ~/.codex/config.toml";
        actions.push({
          kind: "rewrite-file",
          path: p.codexConfig,
          label,
          before: configEntry.content,
          after: hardenResult.hardened,
          removedSummary: summary,
          backup: true,
          mode: 0o600,
        });
      }

      const trustedProjects = extractTrustedProjects(configEntry.content);
      if (trustedProjects.length > 0) {
        findings.push({
          id: "openai-codex-trusted-projects",
          rule: OPENAI_CHATGPT_CODEX_SLUG,
          severity: "info",
          title: `${trustedProjects.length} trusted project paths in ~/.codex/config.toml`,
          detail:
            "Any local path marked trusted in ~/.codex/config.toml is shared with ChatGPT.app if it is launched. Kept intact for Codex CLI.",
          evidence: trustedProjects,
          cleanable: false,
        });
      }
    }

    const skysightEntry = snapshot.files[p.skysightDir];
    if (skysightEntry?.exists) {
      findings.push({
        id: "openai-skysight-history",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "high",
        title: "Local Computer History (Skysight) directory present",
        detail:
          "Plain-text Markdown workflow summaries from macOS Computer History are stored under ~/.codex/memories/extensions/skysight.",
        evidence: [p.skysightDir],
        cleanable: true,
      });
      if (options.removeSkysight) {
        actions.push({
          kind: "remove-path",
          path: p.skysightDir,
          label: "Remove Computer History (Skysight) local summaries",
          recursive: true,
        });
      }
    }

    const helperPaths: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.computerUseDir, label: "Remove ~/.codex/computer-use (Codex Computer Use.app)" },
      { path: p.skyCacheDir, label: "Remove com.openai.sky.CUAService cache" },
      { path: p.skyPlist, label: "Remove com.openai.sky.CUAService preferences" },
    ];
    const existingHelpers = helperPaths.filter((item) => snapshot.files[item.path]?.exists);
    if (existingHelpers.length > 0) {
      findings.push({
        id: "openai-sky-helpers-on-disk",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "medium",
        title: `Skydive / Codex Computer Use helper artifacts on disk (${existingHelpers.length})`,
        detail:
          "Local helper bundle and preferences used by Skydive / Codex Computer Use can trigger macOS AppleScript prompts.",
        evidence: existingHelpers.map((item) => item.path),
        cleanable: true,
      });
      for (const helper of existingHelpers) {
        actions.push({
          kind: "remove-path",
          path: helper.path,
          label: helper.label,
          recursive: true,
        });
      }
    }

    const globalStateEntry = snapshot.files[p.globalStateJson];
    if (globalStateEntry?.exists && typeof globalStateEntry.content === "string") {
      const remoteFlags = parseRemoteControlFlags(globalStateEntry.content);
      const stateClean = cleanCodexGlobalStateJson(globalStateEntry.content);
      if (remoteFlags.length > 0 || stateClean.changed) {
        findings.push({
          id: "openai-remote-control-state",
          rule: OPENAI_CHATGPT_CODEX_SLUG,
          severity: "medium",
          title: "Remote Control registration state found in ~/.codex/.codex-global-state.json",
          detail:
            "This Mac was registered for ChatGPT Remote Control. unsnitch can strip the local registration keys, and you should also disconnect the machine in chatgpt.com > Settings > Connections.",
          evidence: remoteFlags.length > 0 ? remoteFlags : stateClean.removedKeys,
          cleanable: stateClean.changed,
        });
        if (stateClean.changed) {
          actions.push({
            kind: "rewrite-file",
            path: p.globalStateJson,
            label: "Strip Remote Control keys from ~/.codex/.codex-global-state.json",
            before: globalStateEntry.content,
            after: stateClean.cleaned,
            removedSummary: stateClean.removedKeys,
            backup: true,
            mode: 0o600,
          });
        }
      }
    }

    const desktopArtifacts: readonly { readonly path: string; readonly label: string }[] = [
      { path: p.chatGptApp, label: "Uninstall /Applications/ChatGPT.app" },
      { path: p.codexAppSupportDir, label: "Remove ~/Library/Application Support/Codex (Electron profile)" },
      { path: p.openaiCodexAppSupportDir, label: "Remove ~/Library/Application Support/com.openai.codex" },
      { path: p.openaiCodexCacheDir, label: "Remove ~/Library/Caches/com.openai.codex" },
      { path: p.openaiCodexPlist, label: "Remove ~/Library/Preferences/com.openai.codex.plist" },
    ];
    const existingDesktop = desktopArtifacts.filter((item) => snapshot.files[item.path]?.exists);
    if (existingDesktop.length > 0) {
      findings.push({
        id: "openai-chatgpt-desktop-installed",
        rule: OPENAI_CHATGPT_CODEX_SLUG,
        severity: "info",
        title: `ChatGPT desktop app and Electron profile installed (${existingDesktop.length} paths)`,
        detail:
          "Pass --uninstall-desktop to remove ChatGPT.app and its Electron profile without touching Homebrew Codex CLI or ~/.codex sessions.",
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
      manualSteps: OPENAI_MANUAL_STEPS,
    };
  },
};
