#!/usr/bin/env node
import os from "node:os";
import readline from "node:readline/promises";
import { parseArgs } from "node:util";
import { executeActionPlan } from "./adapters/executor.js";
import { openManualStepLinks } from "./adapters/open-links.js";
import { captureSystemSnapshot } from "./adapters/snapshot.js";
import { ALL_APPS, getRulesForApp } from "./apps/index.js";
import {
  formatActionPlan,
  formatAppList,
  formatChecklist,
  formatExecutionResults,
  formatScanReport,
} from "./format.js";
import { collectRulePaths, evaluateRules } from "./planner.js";

const VERSION = "0.3.0";

const HELP_TEXT = `unsnitch ${VERSION} - Audit and clean AI desktop app bridges, config injections, and local memories (unsnitch.ai)

Usage:
  unsnitch [scan] [options]        Read-only audit across all audited apps (or one via --app)
  unsnitch clean [options]         Clean local bridges, injected config blocks, and helper bundles
  unsnitch checklist [options]     Show manual macOS Privacy & cloud account steps
  unsnitch list [options]          List all audited and queued AI apps in the registry

Options:
  --app <slug>                     Scope scan, clean, or checklist to a single app slug
  --dry-run                        Preview cleanup actions without modifying files or stopping processes
  --yes, -y                        Apply cleanup actions without interactive confirmation
  --uninstall-desktop              Also remove desktop app bundles and Electron profiles
  --no-harden                      Skip adding explicit privacy opt-out blocks to config.toml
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
        "no-harden": { type: "boolean", default: false },
        "open-settings": { type: "boolean", default: false },
        open: { type: "boolean", default: false },
        "fail-on-findings": { type: "boolean", default: false },
        "no-color": { type: "boolean", default: false },
        app: { type: "string" },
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
  if (
    command !== "scan" &&
    command !== "clean" &&
    command !== "checklist" &&
    command !== "list"
  ) {
    console.error(`Unknown command: ${command}`);
    console.error("Run `unsnitch --help` for usage.");
    return 1;
  }

  const useColor = !values["no-color"] && !values.json && Boolean(process.stdout.isTTY);

  if (command === "list") {
    if (values.json) {
      console.log(JSON.stringify({ apps: ALL_APPS }, null, 2));
    } else {
      console.log(formatAppList(ALL_APPS, useColor));
    }
    return 0;
  }

  const resolved = getRulesForApp(values.app);
  if (resolved.error) {
    console.error(resolved.error);
    return 1;
  }

  const homeDir = values.home ?? process.env["HOME"] ?? os.homedir();
  const psFixturePath = process.env["UNSNITCH_PS_FIXTURE"];
  const skipApplicationsPath = process.env["UNSNITCH_SKIP_APPLICATIONS"] === "1";

  const paths = collectRulePaths(resolved.rules, homeDir);
  const snapshot = captureSystemSnapshot(paths.inspect, paths.readContent, {
    homeDir,
    ...(psFixturePath ? { psFixturePath } : {}),
    skipApplicationsPath,
  });

  const report = evaluateRules(
    resolved.rules,
    snapshot,
    {
      uninstallDesktop: Boolean(values["uninstall-desktop"]),
      removeSkysight: true,
      hardenConfig: !values["no-harden"],
    },
    values.app,
  );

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
