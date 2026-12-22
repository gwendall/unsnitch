import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

test("web/public/run.sh works across consecutive runs on macOS/Linux and cleans temp dirs", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "unsnitch-runsh-test-"));
  const runSh = path.resolve("web/public/run.sh");
  const bundleUrl = `file://${path.resolve("bin/unsnitch.mjs")}`;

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
      assert.equal(res.stdout.trim(), "0.3.0");
    }

    // Must leave zero leftover unsnitch.* temp directories behind.
    const leftover = fs.readdirSync(tmpRoot);
    assert.deepEqual(leftover, []);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
