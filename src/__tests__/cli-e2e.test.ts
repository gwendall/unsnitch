import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const CLI_PATH = path.resolve("dist/cli.js");

function runCli(
  args: readonly string[],
  env: Readonly<Record<string, string>>,
): { readonly status: number | null; readonly stdout: string; readonly stderr: string } {
  const res = spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: "utf8",
    env: {
      PATH: process.env["PATH"] ?? "",
      ...env,
    },
  });
  return {
    status: res.status,
    stdout: res.stdout,
    stderr: res.stderr,
  };
}

function setupInfectedHome(): { readonly homeDir: string; readonly psFixture: string; readonly cleanPsFixture: string } {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-e2e-"));
  const codexDir = path.join(homeDir, ".codex");
  const skysightDir = path.join(codexDir, "memories", "extensions", "skysight");
  const computerUseDir = path.join(codexDir, "computer-use", "Codex Computer Use.app");
  const denshinAccountDir = path.join(homeDir, ".denshin", "accounts", "codex-test");
  const skyCacheDir = path.join(homeDir, "Library", "Caches", "com.openai.sky.CUAService");
  const prefsDir = path.join(homeDir, "Library", "Preferences");
  const codexAppSupport = path.join(homeDir, "Library", "Application Support", "Codex");

  for (const dir of [
    codexDir,
    skysightDir,
    computerUseDir,
    denshinAccountDir,
    skyCacheDir,
    prefsDir,
    codexAppSupport,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const configPath = path.join(codexDir, "config.toml");
  const infectedToml = `model = "gpt-6.3-astra"
notify = ["${codexDir}/computer-use/Codex Computer Use.app/Contents/SharedSupport/SkyComputerUseClient.app/Contents/MacOS/SkyComputerUseClient", "turn-ended"]

[projects."/Users/dev/code/secret-repo"]
trust_level = "trusted"

# machine:codex-hooks begin
[hooks.state."${codexDir}/hooks.json:stop:0:0"]
trusted_hash = "sha256:deadbeef"

[plugins."computer-use@openai-bundled"]
enabled = true

[mcp_servers.node_repl]
command = "/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node_repl"

[desktop]
ambient-suggestions-enabled = true
# machine:codex-hooks end
`;
  fs.writeFileSync(configPath, infectedToml, { mode: 0o600 });
  fs.symlinkSync(configPath, path.join(denshinAccountDir, "config.toml"));

  fs.writeFileSync(path.join(skysightDir, "2026-12-17.md"), "# Secret workflow log\n");
  fs.writeFileSync(path.join(codexDir, "memories", "user-note.md"), "Keep this manual note.\n");
  fs.writeFileSync(
    path.join(codexDir, ".codex-global-state.json"),
    JSON.stringify({ "electron-local-remote-control-installation-id": "test-id" }),
  );
  fs.writeFileSync(path.join(skyCacheDir, "Cache.db"), "stub");
  fs.writeFileSync(path.join(prefsDir, "com.openai.sky.CUAService.plist"), "stub");
  fs.writeFileSync(path.join(codexAppSupport, "Local State"), "{}");

  // Use a non-existent high PID so SIGTERM safely returns ESRCH without touching real processes.
  const psFixture = path.join(homeDir, "ps-infected.txt");
  fs.writeFileSync(
    psFixture,
    [
      "999991 /Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex exec-server --remote https://codex-cloud-environments.chatgpt.com/api",
      "999992 /opt/homebrew/lib/node_modules/@openai/codex/vendor/bin/codex resume abc",
    ].join("\n") + "\n",
  );

  const cleanPsFixture = path.join(homeDir, "ps-clean.txt");
  fs.writeFileSync(
    cleanPsFixture,
    "999992 /opt/homebrew/lib/node_modules/@openai/codex/vendor/bin/codex resume abc\n",
  );

  return { homeDir, psFixture, cleanPsFixture };
}

test("blind E2E scenario: scan -> dry-run -> refuse non-TTY -> clean --yes -> re-scan clean -> uninstall-desktop", () => {
  const { homeDir, psFixture, cleanPsFixture } = setupInfectedHome();
  const baseEnv = {
    HOME: homeDir,
    UNSNITCH_PS_FIXTURE: psFixture,
    UNSNITCH_SKIP_APPLICATIONS: "1",
  };

  try {
    // 1. Scan with --fail-on-findings exits 2 and reports critical + high findings.
    const scanRes = runCli(["scan", "--json", "--fail-on-findings"], baseEnv);
    assert.equal(scanRes.status, 2, scanRes.stderr);
    const scanJson = JSON.parse(scanRes.stdout) as {
      findings: { id: string; severity: string }[];
      actions: { kind: string; pid?: number; path?: string }[];
    };
    const findingIds = scanJson.findings.map((f) => f.id);
    assert.ok(findingIds.includes("openai-remote-exec-server"));
    assert.ok(findingIds.includes("openai-codex-config-injections"));
    assert.ok(findingIds.includes("openai-skysight-history"));
    assert.ok(findingIds.includes("openai-sky-helpers-on-disk"));
    assert.ok(!scanJson.actions.some((a) => a.kind === "stop-process" && a.pid === 999992));

    // 2. Dry run modifies nothing on disk.
    const dryRes = runCli(["clean", "--dry-run", "--json"], baseEnv);
    assert.equal(dryRes.status, 0, dryRes.stderr);
    assert.ok(fs.existsSync(path.join(homeDir, ".codex", "computer-use")));
    assert.match(
      fs.readFileSync(path.join(homeDir, ".codex", "config.toml"), "utf8"),
      /SkyComputerUseClient/,
    );

    // 3. Non-interactive clean without --yes refuses safely.
    const refuseRes = runCli(["clean"], baseEnv);
    assert.equal(refuseRes.status, 1);
    assert.match(refuseRes.stderr, /--yes/);

    // 4. Clean --yes applies backup, cleans config via realpath without breaking symlink, removes helpers & skysight.
    const cleanRes = runCli(["clean", "--yes", "--json"], baseEnv);
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const codexDir = path.join(homeDir, ".codex");
    const backups = fs.readdirSync(codexDir).filter((name) => name.startsWith("config.toml.bak-"));
    assert.equal(backups.length, 1, "Expected exactly one config.toml backup");
    assert.equal(fs.statSync(path.join(codexDir, backups[0]!)).mode & 0o777, 0o600);

    const cleanedToml = fs.readFileSync(path.join(codexDir, "config.toml"), "utf8");
    assert.equal(fs.statSync(path.join(codexDir, "config.toml")).mode & 0o777, 0o600);
    assert.doesNotMatch(cleanedToml, /SkyComputerUseClient|node_repl|openai-bundled|\[desktop\]/);
    assert.match(cleanedToml, /secret-repo/);
    assert.match(cleanedToml, /\[analytics\]\nenabled = false/);
    assert.match(cleanedToml, /\[feedback\]\nenabled = false/);
    assert.match(cleanedToml, /computer_use = false/);
    assert.match(cleanedToml, /external_agent_memory_import = false/);
    assert.match(cleanedToml, /memories = false/);
    assert.match(cleanedToml, /# machine:codex-hooks end/);

    // Remote control keys stripped from .codex-global-state.json with backup.
    const cleanedState = JSON.parse(
      fs.readFileSync(path.join(codexDir, ".codex-global-state.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(cleanedState["electron-local-remote-control-installation-id"], undefined);
    const stateBackups = fs
      .readdirSync(codexDir)
      .filter((name) => name.startsWith(".codex-global-state.json.bak-"));
    assert.equal(stateBackups.length, 1);

    // Symlink still works and points to cleaned file.
    const symlinkPath = path.join(homeDir, ".denshin", "accounts", "codex-test", "config.toml");
    assert.equal(fs.lstatSync(symlinkPath).isSymbolicLink(), true);
    assert.equal(fs.readFileSync(symlinkPath, "utf8"), cleanedToml);

    // Helpers & skysight removed, user manual memory & desktop profile untouched.
    assert.equal(fs.existsSync(path.join(codexDir, "computer-use")), false);
    assert.equal(fs.existsSync(path.join(codexDir, "memories", "extensions", "skysight")), false);
    assert.equal(fs.existsSync(path.join(homeDir, "Library", "Caches", "com.openai.sky.CUAService")), false);
    assert.equal(fs.existsSync(path.join(homeDir, "Library", "Preferences", "com.openai.sky.CUAService.plist")), false);
    assert.equal(fs.existsSync(path.join(codexDir, "memories", "user-note.md")), true);
    assert.equal(fs.existsSync(path.join(homeDir, "Library", "Application Support", "Codex")), true);

    // 5. Re-scan after clean with clean process list exits 0 with zero cleanup actions.
    const rescanRes = runCli(["scan", "--json", "--fail-on-findings"], {
      ...baseEnv,
      UNSNITCH_PS_FIXTURE: cleanPsFixture,
    });
    assert.equal(rescanRes.status, 0, rescanRes.stderr);
    const rescanJson = JSON.parse(rescanRes.stdout) as { actions: unknown[] };
    assert.equal(rescanJson.actions.length, 0);

    // 6. --uninstall-desktop removes Electron profile while preserving user memories and config.toml.
    const uninstallRes = runCli(["clean", "--yes", "--uninstall-desktop", "--json"], {
      ...baseEnv,
      UNSNITCH_PS_FIXTURE: cleanPsFixture,
    });
    assert.equal(uninstallRes.status, 0, uninstallRes.stderr);
    assert.equal(fs.existsSync(path.join(homeDir, "Library", "Application Support", "Codex")), false);
    assert.equal(fs.existsSync(path.join(codexDir, "memories", "user-note.md")), true);
    assert.equal(fs.existsSync(path.join(codexDir, "config.toml")), true);
  } finally {
    fs.rmSync(homeDir, { recursive: true, force: true });
  }
});
