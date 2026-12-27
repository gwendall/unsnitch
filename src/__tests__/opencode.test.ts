import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  detectAutoShareInJsonc,
  hardenOpenCodeConfigJson,
  hardenOpenCodeServiceJson,
} from "../apps/opencode/hardening.js";
import { opencodeRule } from "../apps/opencode/rule.js";
import type { SystemSnapshot } from "../types.js";

const CLI_PATH = path.resolve("dist/cli.js");

test("hardenOpenCodeServiceJson disables remote OpenTunnel, non-loopback host, and wildcard CORS while preserving password", () => {
  const input = JSON.stringify(
    {
      password: "local-secret-password",
      remote: true,
      remoteAccepted: true,
      hostname: "0.0.0.0",
      port: 49374,
      cors: ["https://localhost:3000", "*"],
    },
    null,
    2,
  );

  const first = hardenOpenCodeServiceJson(input);
  assert.equal(first.changed, true);
  assert.equal(first.findings.length, 4);

  const parsed = JSON.parse(first.hardened) as {
    password: string;
    remote: boolean;
    remoteAccepted?: boolean;
    hostname: string;
    port: number;
    cors: string[];
  };
  assert.equal(parsed.password, "local-secret-password");
  assert.equal(parsed.remote, false);
  assert.equal(parsed.remoteAccepted, undefined);
  assert.equal(parsed.hostname, "127.0.0.1");
  assert.equal(parsed.port, 49374);
  assert.deepEqual(parsed.cors, ["https://localhost:3000"]);

  const second = hardenOpenCodeServiceJson(first.hardened);
  assert.equal(second.changed, false);
});

test("hardenOpenCodeConfigJson disables share auto and autoshare while keeping providers intact", () => {
  const input = JSON.stringify(
    {
      share: "auto",
      autoshare: true,
      provider: { lmstudio: { name: "LM Studio" } },
    },
    null,
    2,
  );

  const res = hardenOpenCodeConfigJson(input);
  assert.equal(res.changed, true);
  const parsed = JSON.parse(res.hardened) as {
    share: string;
    autoshare: boolean;
    provider: { lmstudio: { name: string } };
  };
  assert.equal(parsed.share, "disabled");
  assert.equal(parsed.autoshare, false);
  assert.equal(parsed.provider.lmstudio.name, "LM Studio");

  assert.equal(detectAutoShareInJsonc('{ /* comment */ "share": "auto" }').length, 1);
  assert.equal(detectAutoShareInJsonc('{ "share": "manual" }').length, 0);
});

test("opencodeRule returns zero findings on a default clean OpenCode install and never stops interactive CLI sessions", () => {
  const snapshot: SystemSnapshot = {
    homeDir: "/Users/dev",
    platform: "darwin",
    nowIso: "2026-12-27T02:00:00.000Z",
    processes: [
      { pid: 41001, command: "/Users/dev/.opencode/bin/opencode /Users/dev/code/app" },
    ],
    files: {
      "/Users/dev/.config/opencode/service.json": {
        path: "/Users/dev/.config/opencode/service.json",
        exists: true,
        isDirectory: false,
        mode: 0o600,
        content: '{"password":"local-password"}\n',
      },
      "/Users/dev/.local/share/opencode/auth.json": {
        path: "/Users/dev/.local/share/opencode/auth.json",
        exists: true,
        isDirectory: false,
        mode: 0o600,
      },
    },
  };

  const out = opencodeRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });

  assert.equal(out.findings.length, 0);
  assert.equal(out.actions.length, 0);
});

test("blind E2E CLI flow for opencode: catches opt-in remote exposure, cleans it, and preserves auth.json & opencode.db", () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-opencode-e2e-"));
  const configDir = path.join(homeDir, ".config", "opencode");
  const dataDir = path.join(homeDir, ".local", "share", "opencode");
  const tunnelDir = path.join(dataDir, "tunnels");

  try {
    for (const dir of [configDir, dataDir, tunnelDir]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(configDir, "service.json"),
      JSON.stringify({ password: "keep-me", remote: true, remoteAccepted: true, hostname: "0.0.0.0" }),
      { mode: 0o600 },
    );
    fs.writeFileSync(
      path.join(configDir, "opencode.json"),
      JSON.stringify({ share: "auto", provider: { local: { name: "Local" } } }),
      { mode: 0o600 },
    );
    fs.writeFileSync(path.join(dataDir, "auth.json"), '{"opencode-go":{}}', { mode: 0o600 });
    fs.writeFileSync(path.join(dataDir, "opencode.db"), "sqlite-data", { mode: 0o600 });
    fs.writeFileSync(path.join(tunnelDir, "tunnel.json"), '{"id":"t1"}', { mode: 0o600 });

    const psExposed = path.join(homeDir, "ps-opencode.txt");
    fs.writeFileSync(
      psExposed,
      [
        "999961 /Users/dev/.opencode/bin/opencode serve --service",
        "999962 /Users/dev/.opencode/bin/opencode /Users/dev/code/my-app",
      ].join("\n") + "\n",
    );
    const psClean = path.join(homeDir, "ps-clean.txt");
    fs.writeFileSync(psClean, "999962 /Users/dev/.opencode/bin/opencode /Users/dev/code/my-app\n");

    const env = {
      PATH: process.env["PATH"] ?? "",
      HOME: homeDir,
      UNSNITCH_PS_FIXTURE: psExposed,
      UNSNITCH_SKIP_APPLICATIONS: "1",
    };

    const scanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "opencode", "--json", "--fail-on-findings"],
      { encoding: "utf8", env },
    );
    assert.equal(scanRes.status, 2, scanRes.stderr);

    const cleanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "clean", "--app", "opencode", "--yes", "--json"],
      { encoding: "utf8", env },
    );
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const svc = JSON.parse(
      fs.readFileSync(path.join(configDir, "service.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(svc["password"], "keep-me");
    assert.equal(svc["remote"], false);
    assert.equal(svc["hostname"], "127.0.0.1");

    const cfg = JSON.parse(
      fs.readFileSync(path.join(configDir, "opencode.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(cfg["share"], "disabled");

    assert.equal(fs.existsSync(tunnelDir), false);
    assert.equal(fs.existsSync(path.join(dataDir, "auth.json")), true);
    assert.equal(fs.existsSync(path.join(dataDir, "opencode.db")), true);

    const rescanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "opencode", "--json", "--fail-on-findings"],
      { encoding: "utf8", env: { ...env, UNSNITCH_PS_FIXTURE: psClean } },
    );
    assert.equal(rescanRes.status, 0, rescanRes.stderr);
    const rescanJson = JSON.parse(rescanRes.stdout) as { actions: unknown[]; findings: unknown[] };
    assert.equal(rescanJson.actions.length, 0);
    assert.equal(rescanJson.findings.length, 0);
  } finally {
    fs.rmSync(homeDir, { recursive: true, force: true });
  }
});
