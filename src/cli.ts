#!/usr/bin/env node
import os from "node:os";
import readline from "node:readline/promises";
import { parseArgs } from "node:util";
import { executeActionPlan } from "./adapters/executor.js";
import { openManualStepLinks } from "./adapters/open-links.js";
import { captureSystemSnapshot } from "./adapters/snapshot.js";
import {
  formatActionPlan,
  formatChecklist,
  formatExecutionResults,
  formatScanReport,
} from "./format.js";
import { collectRulePaths, evaluateRules } from "./planner.js";
import { ALL_RULES } from "./rules/index.js";

const VERSION = "0.1.0";

const HELP_TEXT = `unsnitch ${VERSION} - Audit and clean AI desktop app cloud bridges and config injections (unsnitch.ai)

Usage:
  unsnitch [scan] [options]        Read-only audit of active bridges, config injections, and local memories
  unsnitch clean [options]         Clean local bridges, injected config blocks, and helper bundles
  unsnitch checklist [options]     Show manual macOS Privacy & OpenAI cloud steps

Options:
  --dry-run                        Preview cleanup actions without modifying files or stopping processes
  --yes, -y                        Apply cleanup actions without interactive confirmation
  --uninstall-desktop              Also remove /Applications/ChatGPT.app and its Electron profile
  --open-settings, --open          Open macOS Privacy & Security panes (macOS only)
  --fail-on-findings               Exit with code 2 when critical or high findings are detected (scan)
  --json                           Emit machine-readable JSON
  --no-color                       Disable ANSI colors
  --home <path>                    Inspect a custom home directory (useful for tests/sandboxes)
  -v, --version                    Print version
  -h, --help                       Show this help
`;

async function confirmInteractive(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer = (await rl.question(question)).trim().toLowerCase();
    return answer === "y" || answer === "yes";
  } finally {
    rl.close();
  }
}

async function main(): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        help: { type: "boolean", short: "h", default: false },
        version: { type: "boolean", short: "v", default: false },
        json: { type: "boolean", default: false },
        "dry-run": { type: "boolean", default: false },
        yes: { type: "boolean", short: "y", default: false },
        "uninstall-desktop": { type: "boolean", default: false },
        "open-settings": { type: "boolean", default: false },
        open: { type: "boolean", default: false },
        "fail-on-findings": { type: "boolean", default: false },
        "no-color": { type: "boolean", default: false },
        home: { type: "string" },
      },
    });
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    console.error("Run `unsnitch --help` for usage.");
    return 1;
  }

  const { values, positionals } = parsed;
  if (values.help) {
    console.log(HELP_TEXT.trimEnd());
    return 0;
  }
  if (values.version) {
    console.log(VERSION);
    return 0;
  }

  const command = positionals[0] ?? "scan";
  if (command !== "scan" && command !== "clean" && command !== "checklist") {
    console.error(`Unknown command: ${command}`);
    console.error("Run `unsnitch --help` for usage.");
    return 1;
  }

  const homeDir = values.home ?? process.env["HOME"] ?? os.homedir();
  const useColor = !values["no-color"] && !values.json && Boolean(process.stdout.isTTY);
  const psFixturePath = process.env["UNSNITCH_PS_FIXTURE"];
  const skipApplicationsPath = process.env["UNSNITCH_SKIP_APPLICATIONS"] === "1";

  const paths = collectRulePaths(ALL_RULES, homeDir);
  const snapshot = captureSystemSnapshot(paths.inspect, paths.readContent, {
    homeDir,
    ...(psFixturePath ? { psFixturePath } : {}),
    skipApplicationsPath,
  });

  const report = evaluateRules(ALL_RULES, snapshot, {
    uninstallDesktop: Boolean(values["uninstall-desktop"]),
    removeSkysight: true,
  });

  if (command === "checklist") {
    const shouldOpen = Boolean(values.open || values["open-settings"]);
    const opened = shouldOpen ? openManualStepLinks(report.manualSteps, "macos") : [];
    if (values.json) {
      console.log(JSON.stringify({ manualSteps: report.manualSteps, opened }, null, 2));
    } else {
      console.log(formatChecklist(report.manualSteps, useColor));
      if (opened.length > 0) {
        console.log(`\nOpened ${opened.length} macOS System Settings pane(s).`);
      }
    }
    return 0;
  }

  if (command === "scan") {
    if (values.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatScanReport(report, useColor));
    }
    if (values["fail-on-findings"]) {
      const hasSevere = report.findings.some(
        (f) => f.severity === "critical" || f.severity === "high",
      );
      if (hasSevere) return 2;
    }
    return 0;
  }

  // command === "clean"
  const dryRun = Boolean(values["dry-run"]);
  if (report.actions.length === 0) {
    if (values.json) {
      console.log(JSON.stringify({ dryRun, actions: [], results: [] }, null, 2));
    } else {
      console.log(formatActionPlan(report.actions, useColor));
      console.log("");
      console.log(formatChecklist(report.manualSteps, useColor));
    }
    return 0;
  }

  if (!dryRun && !values.yes) {
    if (!process.stdin.isTTY) {
      console.error("Refusing to modify files in non-interactive mode without --yes or --dry-run.");
      return 1;
    }
    console.log(formatActionPlan(report.actions, useColor));
    console.log("");
    const ok = await confirmInteractive("Apply these local cleanup actions? [y/N] ");
    if (!ok) {
      console.log("Aborted. Nothing was modified.");
      return 0;
    }
  }

  const results = executeActionPlan(report.actions, {
    homeDir,
    dryRun,
  });

  const opened =
    !dryRun && (values["open-settings"] || values.open)
      ? openManualStepLinks(report.manualSteps, "macos")
      : [];

  if (values.json) {
    console.log(JSON.stringify({ dryRun, actions: report.actions, results, opened }, null, 2));
  } else if (dryRun) {
    console.log(formatActionPlan(report.actions, useColor));
    console.log("\nDry run complete. Re-run with --yes to apply.");
  } else {
    console.log(formatExecutionResults(results, useColor));
    if (opened.length > 0) {
      console.log(`\nOpened ${opened.length} macOS System Settings pane(s).`);
    }
    console.log("");
    console.log(formatChecklist(report.manualSteps, useColor));
  }

  const anyFailed = results.some((r) => r.status === "failed");
  return anyFailed ? 1 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
