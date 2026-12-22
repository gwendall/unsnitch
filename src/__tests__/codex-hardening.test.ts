import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanCodexGlobalStateJson,
  hardenCodexConfigToml,
} from "../codex-hardening.js";

test("hardenCodexConfigToml inserts privacy blocks before # machine:codex-hooks begin and is idempotent", () => {
  const input = `model = "gpt-6.3-astra"
model_reasoning_effort = "xhigh"

[projects."/Users/dev/code"]
trust_level = "trusted"

[tui]
sidebar_width_percent = 42

# machine:codex-hooks begin
[hooks.state."/Users/dev/.codex/hooks.json:stop:0:0"]
trusted_hash = "sha256:abc123"
# machine:codex-hooks end
`;

  const first = hardenCodexConfigToml(input);
  assert.equal(first.changed, true);
  assert.equal(first.missingLabels.length, 5);

  assert.match(first.hardened, /\[analytics\]\nenabled = false/);
  assert.match(first.hardened, /\[feedback\]\nenabled = false/);
  assert.match(first.hardened, /\[features\]\ncomputer_use = false\nexternal_agent_memory_import = false\nmemories = false/);

  // Must stay before # machine:codex-hooks begin so managed hooks remain at EOF.
  const featuresIdx = first.hardened.indexOf("[features]");
  const hooksIdx = first.hardened.indexOf("# machine:codex-hooks begin");
  assert.ok(featuresIdx > 0 && hooksIdx > featuresIdx);

  // Preserves user config.
  assert.match(first.hardened, /\[projects\."\/Users\/dev\/code"\]/);
  assert.match(first.hardened, /trusted_hash = "sha256:abc123"/);

  // Strictly idempotent on second pass.
  const second = hardenCodexConfigToml(first.hardened);
  assert.equal(second.changed, false);
  assert.equal(second.hardened, first.hardened);
  assert.deepEqual(second.missingLabels, []);
});

test("hardenCodexConfigToml updates existing sections without clobbering unrelated keys", () => {
  const input = `[analytics]
enabled = true

[features]
hooks = true
computer_use = true
`;

  const res = hardenCodexConfigToml(input);
  assert.equal(res.changed, true);
  assert.match(res.hardened, /\[analytics\]\nenabled = false/);
  assert.match(res.hardened, /hooks = true/);
  assert.match(res.hardened, /computer_use = false/);
  assert.match(res.hardened, /external_agent_memory_import = false/);
  assert.match(res.hardened, /memories = false/);
  assert.match(res.hardened, /\[feedback\]\nenabled = false/);

  const second = hardenCodexConfigToml(res.hardened);
  assert.equal(second.changed, false);
});

test("cleanCodexGlobalStateJson strips only Remote Control keys and preserves other state", () => {
  const input = JSON.stringify({
    "desktop-first-seen-at-ms": 12345,
    "electron-local-remote-control-installation-id": "id-1",
    "electron-remote-control-catalog-ready": true,
    "electron-remote-control-config-migration-completed": true,
    "electron-account-remote-preference:abc": true,
    "client-session-enabled": true,
  });

  const res = cleanCodexGlobalStateJson(input);
  assert.equal(res.changed, true);
  assert.equal(res.removedKeys.length, 4);

  const parsed = JSON.parse(res.cleaned) as Record<string, unknown>;
  assert.equal(parsed["desktop-first-seen-at-ms"], 12345);
  assert.equal(parsed["client-session-enabled"], true);
  assert.equal(parsed["electron-local-remote-control-installation-id"], undefined);
  assert.equal(parsed["electron-remote-control-catalog-ready"], undefined);

  const second = cleanCodexGlobalStateJson(res.cleaned);
  assert.equal(second.changed, false);
});
