import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  hardenClaudeSettingsJson,
  hardenClaudeStateJson,
} from "../apps/claude-code/hardening.js";
import { claudeCodeRule } from "../apps/claude-code/rule.js";
import type { SystemSnapshot } from "../types.js";

const CLI_PATH = path.resolve("dist/cli.js");

test("hardenClaudeSettingsJson merges all 5 privacy env vars while preserving existing env, hooks, and plugins", () => {
  const input = JSON.stringify(
    {
      env: { CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS: "4" },
      model: "opus",
      hooks: { PreToolUse: [{ matcher: "Bash" }] },
      enabledPlugins: { "swift-lsp@claude-plugins-official": true },
    },
    null,
    2,
  );

  const first = hardenClaudeSettingsJson(input);
  assert.equal(first.changed, true);
  assert.equal(first.missingLabels.length, 5);

  const parsed = JSON.parse(first.hardened) as {
    env: Record<string, string>;
    model: string;
    hooks: Record<string, unknown>;
    enabledPlugins: Record<string, boolean>;
  };
  assert.equal(parsed.env["CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS"], "4");
  assert.equal(parsed.env["CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"], "1");
  assert.equal(parsed.env["DISABLE_TELEMETRY"], "1");
  assert.equal(parsed.env["DISABLE_ERROR_REPORTING"], "1");
  assert.equal(parsed.env["DISABLE_FEEDBACK_COMMAND"], "1");
  assert.equal(parsed.env["CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY"], "1");
  assert.equal(parsed.model, "opus");
  assert.deepEqual(parsed.hooks, { PreToolUse: [{ matcher: "Bash" }] });
  assert.equal(parsed.enabledPlugins["swift-lsp@claude-plugins-official"], true);

  const second = hardenClaudeSettingsJson(first.hardened);
  assert.equal(second.changed, false);
  assert.equal(second.hardened, first.hardened);
});

test("hardenClaudeStateJson disables claudeInChromeDefaultEnabled and preserves other keys", () => {
  const input = JSON.stringify({
    numStartups: 42,
    claudeInChromeDefaultEnabled: true,
    deepLinkTerminal: "Ghostty",
  });

  const res = hardenClaudeStateJson(input);
  assert.equal(res.changed, true);
  const parsed = JSON.parse(res.hardened) as Record<string, unknown>;
  assert.equal(parsed["claudeInChromeDefaultEnabled"], false);
  assert.equal(parsed["numStartups"], 42);
  assert.equal(parsed["deepLinkTerminal"], "Ghostty");

  const second = hardenClaudeStateJson(res.hardened);
  assert.equal(second.changed, false);
});

test("claudeCodeRule stops remote-control and chrome-native-host but never touches interactive Claude CLI sessions", () => {
  const snapshot: SystemSnapshot = {
    homeDir: "/Users/dev",
    platform: "darwin",
    nowIso: "2026-12-26T14:00:00.000Z",
    processes: [
      { pid: 38250, command: "/Users/dev/.local/bin/claude --chrome-native-host" },
      { pid: 44100, command: "/Users/dev/.local/bin/claude --remote-control dev-box" },
      { pid: 73756, command: "/Users/dev/.local/bin/claude --session-id abc-123" },
    ],
    files: {},
  };

  const out = claudeCodeRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });

  const stoppedPids = out.actions
    .filter((a) => a.kind === "stop-process")
    .map((a) => a.pid)
    .sort((a, b) => a - b);

  assert.deepEqual(stoppedPids, [38250, 44100]);
  assert.ok(!stoppedPids.includes(73756), "Must never stop interactive claude CLI sessions");
});

test("blind E2E CLI flow for claude-code: scan -> clean --yes -> re-scan clean (preserves hooks & projects)", () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-claude-e2e-"));
  const claudeDir = path.join(homeDir, ".claude");
  const telemetryDir = path.join(claudeDir, "telemetry");
  const chromeDir = path.join(claudeDir, "chrome");
  const daemonDir = path.join(claudeDir, "daemon");
  const projectsDir = path.join(claudeDir, "projects");
  const manifestDir = path.join(
    homeDir,
    "Library",
    "Application Support",
    "Google",
    "Chrome",
    "NativeMessagingHosts",
  );

  try {
    for (const dir of [claudeDir, telemetryDir, chromeDir, daemonDir, projectsDir, manifestDir]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(claudeDir, "settings.json"),
      JSON.stringify({ env: { MY_VAR: "keep" }, hooks: { Stop: [] } }, null, 2),
      { mode: 0o600 },
    );
    fs.writeFileSync(
      path.join(homeDir, ".claude.json"),
      JSON.stringify({ claudeInChromeDefaultEnabled: true, numStartups: 10 }),
      { mode: 0o600 },
    );
    fs.writeFileSync(path.join(telemetryDir, "1p_failed_events.sample.json"), "{}");
    fs.writeFileSync(path.join(chromeDir, "chrome-native-host"), "#!/bin/sh\n");
    fs.writeFileSync(
      path.join(manifestDir, "com.anthropic.claude_code_browser_extension.json"),
      '{"name":"com.anthropic.claude_code_browser_extension"}',
    );
    fs.writeFileSync(path.join(daemonDir, "control.key"), "key");
    fs.writeFileSync(path.join(claudeDir, "daemon.log"), "daemon start\n");
    fs.writeFileSync(path.join(projectsDir, "keep-me.jsonl"), "{}\n");

    const psInfected = path.join(homeDir, "ps-claude.txt");
    fs.writeFileSync(
      psInfected,
      [
        "999971 /Users/dev/.local/bin/claude --chrome-native-host",
        "999972 /Users/dev/.local/bin/claude --session-id active-work",
      ].join("\n") + "\n",
    );
    const psClean = path.join(homeDir, "ps-clean.txt");
    fs.writeFileSync(psClean, "999972 /Users/dev/.local/bin/claude --session-id active-work\n");

    const env = {
      PATH: process.env["PATH"] ?? "",
      HOME: homeDir,
      UNSNITCH_PS_FIXTURE: psInfected,
      UNSNITCH_SKIP_APPLICATIONS: "1",
    };

    const scanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "claude-code", "--json", "--fail-on-findings"],
      { encoding: "utf8", env },
    );
    assert.equal(scanRes.status, 2, scanRes.stderr);

    const cleanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "clean", "--app", "claude-code", "--yes", "--json"],
      { encoding: "utf8", env },
    );
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const settings = JSON.parse(
      fs.readFileSync(path.join(claudeDir, "settings.json"), "utf8"),
    ) as { env: Record<string, string>; hooks: Record<string, unknown> };
    assert.equal(settings.env["MY_VAR"], "keep");
    assert.equal(settings.env["CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"], "1");
    assert.deepEqual(settings.hooks, { Stop: [] });

    const state = JSON.parse(
      fs.readFileSync(path.join(homeDir, ".claude.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(state["claudeInChromeDefaultEnabled"], false);

    assert.equal(fs.existsSync(telemetryDir), false);
    assert.equal(fs.existsSync(chromeDir), false);
    assert.equal(fs.existsSync(daemonDir), false);
    assert.equal(
      fs.existsSync(path.join(manifestDir, "com.anthropic.claude_code_browser_extension.json")),
      false,
    );
    assert.equal(fs.existsSync(path.join(projectsDir, "keep-me.jsonl")), true);

    const rescanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "claude-code", "--json", "--fail-on-findings"],
      { encoding: "utf8", env: { ...env, UNSNITCH_PS_FIXTURE: psClean } },
    );
    assert.equal(rescanRes.status, 0, rescanRes.stderr);
    const rescanJson = JSON.parse(rescanRes.stdout) as { actions: unknown[] };
    assert.equal(rescanJson.actions.length, 0);
  } finally {
    fs.rmSync(homeDir, { recursive: true, force: true });
  }
});
