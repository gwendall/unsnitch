import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

test("web/public/run.sh verifies SHA-256 across consecutive runs and cleans temp dirs", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-runsh-test-"));
  const runSh = path.resolve("web/public/run.sh");
  const bundleUrl = `file://${path.resolve("bin/unsnitch.mjs")}`;
  const pkg = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8")) as { version: string };

  try {
    for (let i = 0; i < 2; i += 1) {
      const res = spawnSync("sh", [runSh, "--version"], {
        encoding: "utf8",
        env: {
          PATH: process.env["PATH"] ?? "",
          TMPDIR: tmpRoot,
          UNSNITCH_BUNDLE_URL: bundleUrl,
        },
      });
      assert.equal(res.status, 0, res.stderr);
      assert.equal(res.stdout.trim(), pkg.version);
    }

    // Tampered sha256 must fail loudly and still clean up temp dir.
    const badSha = path.join(tmpRoot, "bad.sha256");
    fs.writeFileSync(badSha, "0000000000000000000000000000000000000000000000000000000000000000  unsnitch.mjs\n");
    const failRes = spawnSync("sh", [runSh, "--version"], {
      encoding: "utf8",
      env: {
        PATH: process.env["PATH"] ?? "",
        TMPDIR: tmpRoot,
        UNSNITCH_BUNDLE_URL: bundleUrl,
        UNSNITCH_SHA_URL: `file://${badSha}`,
      },
    });
    assert.equal(failRes.status, 1);
    assert.match(failRes.stderr, /SHA-256 verification failed/);
    fs.rmSync(badSha);

    const leftover = fs.readdirSync(tmpRoot);
    assert.deepEqual(leftover, []);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
