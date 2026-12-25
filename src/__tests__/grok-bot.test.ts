import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  disableGrokBotGateJson,
  hardenGrokBotSettingsJson,
} from "../apps/grok-bot/hardening.js";
import { grokBotRule } from "../apps/grok-bot/rule.js";
import type { SystemSnapshot } from "../types.js";

const CLI_PATH = path.resolve("dist/cli.js");

test("hardenGrokBotSettingsJson disables permissive flags, clears box URLs, and is idempotent", () => {
  const input = JSON.stringify(
    {
      activeAccountScope: "abc",
      egressTunnelCommittedBoxUrls: ["wss://pod-1.us14.cursorvm.com/"],
      egressTunnelEnabled: false,
      localEgressAllowed: true,
      messagesEnabled: false,
      messagesReadEnabled: true,
      messagesSendEnabled: true,
      macMailSendEnabled: false,
      webauthnProxyEnabled: true,
      version: 1,
    },
    null,
    2,
  );

  const first = hardenGrokBotSettingsJson(input);
  assert.equal(first.changed, true);
  assert.equal(first.findings.length, 5);

  const parsed = JSON.parse(first.hardened) as Record<string, unknown>;
  assert.equal(parsed["activeAccountScope"], "abc");
  assert.equal(parsed["localEgressAllowed"], false);
  assert.equal(parsed["messagesReadEnabled"], false);
  assert.equal(parsed["messagesSendEnabled"], false);
  assert.equal(parsed["webauthnProxyEnabled"], false);
  assert.deepEqual(parsed["egressTunnelCommittedBoxUrls"], []);

  const second = hardenGrokBotSettingsJson(first.hardened);
  assert.equal(second.changed, false);
  assert.equal(second.hardened, first.hardened);
});

test("disableGrokBotGateJson flips isOn true to false and skips already-off gates", () => {
  const onRes = disableGrokBotGateJson('{"isOn":true}');
  assert.equal(onRes.isOn, true);
  assert.deepEqual(JSON.parse(onRes.cleaned), { isOn: false });

  const offRes = disableGrokBotGateJson('{"isOn":false}');
  assert.equal(offRes.isOn, false);
});

test("grokBotRule stops verified gateway daemon PIDs and ignores unrelated PIDs", () => {
  const home = "/Users/dev";
  const snapshot: SystemSnapshot = {
    homeDir: home,
    platform: "darwin",
    nowIso: "2026-12-25T22:15:00.000Z",
    processes: [
      {
        pid: 91353,
        command: "/Applications/Grok Bot.app/Contents/Frameworks/Grok Bot Helper.app/Contents/MacOS/Grok Bot Helper --type=utility",
      },
      {
        pid: 91357,
        command: "/Users/dev/.grokbot/computer-use/Grok Bot Computer Use.app/Contents/MacOS/CUGrokBotService",
      },
      {
        pid: 90999,
        command: "/Applications/Grok Bot.app/Contents/MacOS/Grok Bot",
      },
      {
        // Recycled PID not belonging to Grok Bot: must NEVER be signaled!
        pid: 91084,
        command: "/usr/bin/ssh dev@example.com",
      },
    ],
    files: {
      [path.join(home, ".grokbot", "local-exec-daemon.json")]: {
        path: path.join(home, ".grokbot", "local-exec-daemon.json"),
        exists: true,
        isDirectory: false,
        content: JSON.stringify({ pid: 91353 }),
      },
      [path.join(home, ".grokbot", "local-exec-supervisor.json")]: {
        path: path.join(home, ".grokbot", "local-exec-supervisor.json"),
        exists: true,
        isDirectory: false,
        content: JSON.stringify({ pid: 91084 }),
      },
    },
  };

  const out = grokBotRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });

  const stoppedPids = out.actions
    .filter((a) => a.kind === "stop-process")
    .map((a) => a.pid)
    .sort((a, b) => a - b);

  assert.deepEqual(stoppedPids, [90999, 91353, 91357]);
  assert.ok(!stoppedPids.includes(91084), "Must not stop non-Grok-Bot recycled PID");
  assert.ok(out.findings.some((f) => f.id === "grokbot-local-exec-gateway-running" && f.severity === "critical"));
});

test("blind E2E CLI flow for grok-bot: scan -> clean --yes -> re-scan clean -> uninstall-desktop", () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-grokbot-e2e-"));
  const grokDir = path.join(homeDir, ".grokbot");
  const cuDir = path.join(grokDir, "computer-use", "Grok Bot Computer Use.app");
  const prefsDir = path.join(homeDir, "Library", "Preferences");
  const appSupportDir = path.join(homeDir, "Library", "Application Support", "Grok Bot");
  const cacheDir = path.join(homeDir, "Library", "Caches", "com.anysphere.sand");

  try {
    for (const dir of [grokDir, cuDir, prefsDir, appSupportDir, cacheDir]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(grokDir, "settings.json"),
      JSON.stringify({
        localEgressAllowed: true,
        messagesReadEnabled: true,
        messagesSendEnabled: true,
        webauthnProxyEnabled: true,
        egressTunnelCommittedBoxUrls: ["wss://example.us14.cursorvm.com/"],
      }),
      { mode: 0o600 },
    );
    fs.writeFileSync(path.join(grokDir, "mac-device-tools-gate.json"), '{"isOn":true}', { mode: 0o600 });
    fs.writeFileSync(path.join(grokDir, "local-computer-use-gate.json"), '{"isOn":false}', { mode: 0o600 });
    fs.writeFileSync(path.join(grokDir, "local-exec-daemon.json"), JSON.stringify({ pid: 999981 }));
    fs.writeFileSync(path.join(grokDir, "local-exec-daemon-connection.json"), '{"sandSealedFile":1}');
    fs.writeFileSync(path.join(grokDir, "local-exec-daemon-credential.json"), '{"sandSealedFile":1}');
    fs.writeFileSync(path.join(grokDir, "local-exec-daemon.log"), "[sand-local-exec-daemon] started\n");
    fs.writeFileSync(path.join(prefsDir, "co.anysphere.grok-bot-computer-use.plist"), "stub");
    fs.writeFileSync(path.join(appSupportDir, "desktop-status.json"), '{"signedIn":true}');

    const psInfected = path.join(homeDir, "ps-grok.txt");
    fs.writeFileSync(
      psInfected,
      [
        "999981 /Applications/Grok Bot.app/Contents/Frameworks/Grok Bot Helper.app/Contents/MacOS/Grok Bot Helper --type=utility",
        "999982 /Users/dev/.grokbot/computer-use/Grok Bot Computer Use.app/Contents/MacOS/CUGrokBotService",
      ].join("\n") + "\n",
    );
    const psClean = path.join(homeDir, "ps-clean.txt");
    fs.writeFileSync(psClean, "");

    const env = {
      PATH: process.env["PATH"] ?? "",
      HOME: homeDir,
      UNSNITCH_PS_FIXTURE: psInfected,
      UNSNITCH_SKIP_APPLICATIONS: "1",
    };

    const scanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "grok-bot", "--json", "--fail-on-findings"],
      { encoding: "utf8", env },
    );
    assert.equal(scanRes.status, 2, scanRes.stderr);
    const scanJson = JSON.parse(scanRes.stdout) as { findings: { id: string }[] };
    const ids = scanJson.findings.map((f) => f.id);
    assert.ok(ids.includes("grokbot-local-exec-gateway-running"));
    assert.ok(ids.includes("grokbot-cu-service-running"));
    assert.ok(ids.includes("grokbot-permissive-settings"));
    assert.ok(ids.includes("grokbot-active-tool-gates"));
    assert.ok(ids.includes("grokbot-gateway-and-helper-artifacts"));

    const cleanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "clean", "--app", "grok-bot", "--yes", "--json"],
      { encoding: "utf8", env },
    );
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const hardenedSettings = JSON.parse(
      fs.readFileSync(path.join(grokDir, "settings.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(hardenedSettings["localEgressAllowed"], false);
    assert.equal(hardenedSettings["webauthnProxyEnabled"], false);
    assert.deepEqual(hardenedSettings["egressTunnelCommittedBoxUrls"], []);

    const hardenedGate = JSON.parse(
      fs.readFileSync(path.join(grokDir, "mac-device-tools-gate.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(hardenedGate["isOn"], false);

    assert.equal(fs.existsSync(path.join(grokDir, "computer-use")), false);
    assert.equal(fs.existsSync(path.join(grokDir, "local-exec-daemon-connection.json")), false);
    assert.equal(fs.existsSync(path.join(grokDir, "local-exec-daemon-credential.json")), false);
    assert.equal(fs.existsSync(appSupportDir), true);

    const rescanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "grok-bot", "--json", "--fail-on-findings"],
      { encoding: "utf8", env: { ...env, UNSNITCH_PS_FIXTURE: psClean } },
    );
    assert.equal(rescanRes.status, 0, rescanRes.stderr);
    const rescanJson = JSON.parse(rescanRes.stdout) as { actions: unknown[] };
    assert.equal(rescanJson.actions.length, 0);

    const uninstallRes = spawnSync(
      process.execPath,
      [CLI_PATH, "clean", "--app", "grok-bot", "--yes", "--uninstall-desktop", "--json"],
      { encoding: "utf8", env: { ...env, UNSNITCH_PS_FIXTURE: psClean } },
    );
    assert.equal(uninstallRes.status, 0, uninstallRes.stderr);
    assert.equal(fs.existsSync(appSupportDir), false);
    assert.equal(fs.existsSync(cacheDir), false);
  } finally {
    fs.rmSync(homeDir, { recursive: true, force: true });
  }
});
