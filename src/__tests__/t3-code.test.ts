import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { hardenT3SettingsJson } from "../apps/t3-code/hardening.js";
import { t3CodeRule } from "../apps/t3-code/rule.js";
import type { SystemSnapshot } from "../types.js";

const CLI_PATH = path.resolve("dist/cli.js");

test("hardenT3SettingsJson enforces lockdown flags, flips usageAccess to denied, and preserves user settings", () => {
  const input = JSON.stringify(
    {
      projectSettingsFolded: true,
      idleCompaction: "onReturn",
      providerInstances: {
        codex: { driver: "codex", usageAccess: "allowed" },
        claudeAgent: { driver: "claudeAgent", usageAccess: "allowed" },
        custom: { driver: "antigravity", enabled: true, usageAccess: "denied" },
      },
    },
    null,
    2,
  );

  const first = hardenT3SettingsJson(input);
  assert.equal(first.changed, true);
  assert.equal(first.findings.length, 6);

  const parsed = JSON.parse(first.hardened) as {
    projectSettingsFolded: boolean;
    idleCompaction: string;
    enablePreviewTunnel: boolean;
    enableAgentBrowserAccess: boolean;
    requireConnectDeviceApproval: boolean;
    enableAgentDeviceAccess: boolean;
    providerInstances: Record<string, { usageAccess: string; enabled?: boolean }>;
  };

  assert.equal(parsed.projectSettingsFolded, true);
  assert.equal(parsed.idleCompaction, "onReturn");
  assert.equal(parsed.enablePreviewTunnel, false);
  assert.equal(parsed.enableAgentBrowserAccess, false);
  assert.equal(parsed.requireConnectDeviceApproval, true);
  assert.equal(parsed.enableAgentDeviceAccess, false);
  assert.equal(parsed.providerInstances["codex"]?.usageAccess, "denied");
  assert.equal(parsed.providerInstances["claudeAgent"]?.usageAccess, "denied");
  assert.equal(parsed.providerInstances["custom"]?.usageAccess, "denied");
  assert.equal(parsed.providerInstances["custom"]?.enabled, true);

  const second = hardenT3SettingsJson(first.hardened);
  assert.equal(second.changed, false);
  assert.equal(second.hardened, first.hardened);
});

test("t3CodeRule stops t3 cloudflared tunnels and flags permissive clerk-tokens mode without touching unrelated processes", () => {
  const clerkPath = "/Users/dev/.t3/userdata/clerk-tokens.json";
  const snapshot: SystemSnapshot = {
    homeDir: "/Users/dev",
    platform: "darwin",
    nowIso: "2026-12-26T15:30:00.000Z",
    processes: [
      { pid: 55101, command: "/usr/local/bin/cloudflared tunnel --url http://127.0.0.1:3773 --config /Users/dev/.t3/tunnel.yml" },
      { pid: 55102, command: "/Applications/T3 Code (Beta).app/Contents/MacOS/T3 Code (Beta)" },
      { pid: 55103, command: "/opt/homebrew/bin/codex" },
    ],
    files: {
      [clerkPath]: {
        path: clerkPath,
        exists: true,
        isDirectory: false,
        sizeBytes: 741,
        mode: 0o666,
      },
    },
  };

  const out = t3CodeRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });

  const stoppedPids = out.actions
    .filter((a) => a.kind === "stop-process")
    .map((a) => a.pid);

  assert.deepEqual(stoppedPids, [55101]);
  const credFinding = out.findings.find((f) => f.id === "t3-cloud-link-credentials");
  assert.ok(credFinding);
  assert.match(credFinding.evidence[0] ?? "", /0666 - permissive/);
});

test("blind E2E CLI flow for t3-code: scan -> clean --yes -> re-scan clean (preserves statev2.sqlite)", () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-t3-e2e-"));
  const t3Dir = path.join(homeDir, ".t3");
  const userdataDir = path.join(t3Dir, "userdata");
  const secretsDir = path.join(userdataDir, "secrets");
  const logsDir = path.join(userdataDir, "logs");

  try {
    for (const dir of [t3Dir, userdataDir, secretsDir, logsDir]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      path.join(userdataDir, "settings.json"),
      JSON.stringify(
        {
          idleCompaction: "onReturn",
          providerInstances: {
            codex: { driver: "codex", usageAccess: "allowed" },
          },
        },
        null,
        2,
      ),
      { mode: 0o600 },
    );
    fs.writeFileSync(
      path.join(userdataDir, "clerk-tokens.json"),
      JSON.stringify({ __clerk_client_jwt: "sample-jwt" }),
      { mode: 0o666 },
    );
    fs.chmodSync(path.join(userdataDir, "clerk-tokens.json"), 0o666);
    fs.writeFileSync(path.join(secretsDir, "cloud-link-ed25519-key-pair.bin"), "keypair");
    fs.writeFileSync(path.join(userdataDir, "anonymous-id"), "anon-123");
    fs.writeFileSync(path.join(t3Dir, "usage-host-id"), "host-123");
    fs.writeFileSync(path.join(userdataDir, "usage-scan-cache-v18.json"), "{}");
    fs.writeFileSync(path.join(userdataDir, "usage-antigravity-cache-v1.json"), "{}");
    fs.writeFileSync(path.join(logsDir, "server.trace.ndjson"), "{}\n");
    fs.writeFileSync(path.join(userdataDir, "statev2.sqlite"), "keep-local-threads");

    const psFixture = path.join(homeDir, "ps-empty.txt");
    fs.writeFileSync(psFixture, "999980 /opt/homebrew/bin/codex\n");

    const env = {
      PATH: process.env["PATH"] ?? "",
      HOME: homeDir,
      UNSNITCH_PS_FIXTURE: psFixture,
      UNSNITCH_SKIP_APPLICATIONS: "1",
    };

    const scanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "t3-code", "--json", "--fail-on-findings"],
      { encoding: "utf8", env },
    );
    assert.equal(scanRes.status, 2, scanRes.stderr);

    const cleanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "clean", "--app", "t3-code", "--yes", "--json"],
      { encoding: "utf8", env },
    );
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const settings = JSON.parse(
      fs.readFileSync(path.join(userdataDir, "settings.json"), "utf8"),
    ) as {
      idleCompaction: string;
      enablePreviewTunnel: boolean;
      enableAgentBrowserAccess: boolean;
      requireConnectDeviceApproval: boolean;
      enableAgentDeviceAccess: boolean;
      providerInstances: { codex: { usageAccess: string } };
    };
    assert.equal(settings.idleCompaction, "onReturn");
    assert.equal(settings.enablePreviewTunnel, false);
    assert.equal(settings.enableAgentBrowserAccess, false);
    assert.equal(settings.requireConnectDeviceApproval, true);
    assert.equal(settings.enableAgentDeviceAccess, false);
    assert.equal(settings.providerInstances.codex.usageAccess, "denied");

    assert.equal(fs.existsSync(path.join(userdataDir, "clerk-tokens.json")), false);
    assert.equal(fs.existsSync(path.join(secretsDir, "cloud-link-ed25519-key-pair.bin")), false);
    assert.equal(fs.existsSync(path.join(userdataDir, "anonymous-id")), false);
    assert.equal(fs.existsSync(path.join(t3Dir, "usage-host-id")), false);
    assert.equal(fs.existsSync(path.join(userdataDir, "usage-scan-cache-v18.json")), false);
    assert.equal(fs.existsSync(path.join(userdataDir, "usage-antigravity-cache-v1.json")), false);
    assert.equal(fs.existsSync(logsDir), false);
    assert.equal(fs.existsSync(path.join(userdataDir, "statev2.sqlite")), true);

    const rescanRes = spawnSync(
      process.execPath,
      [CLI_PATH, "scan", "--app", "t3-code", "--json", "--fail-on-findings"],
      { encoding: "utf8", env },
    );
    assert.equal(rescanRes.status, 0, rescanRes.stderr);
    const rescanJson = JSON.parse(rescanRes.stdout) as { actions: unknown[] };
    assert.equal(rescanJson.actions.length, 0);
  } finally {
    fs.rmSync(homeDir, { recursive: true, force: true });
  }
});
