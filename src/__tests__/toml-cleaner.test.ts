import assert from "node:assert/strict";
import test from "node:test";
import { cleanCodexConfigToml, extractTrustedProjects } from "../toml-cleaner.js";

const INFECTED_CONFIG = `model = "gpt-6.3-astra"
model_reasoning_effort = "high"
notify = ["/Users/dev/.codex/computer-use/Codex Computer Use.app/Contents/SharedSupport/SkyComputerUseClient.app/Contents/MacOS/SkyComputerUseClient", "turn-ended"]

[projects."/Users/dev/code"]
trust_level = "trusted"

[projects."/Users/dev/code/app"]
trust_level = "trusted"

[tui]
sidebar_width_percent = 30

[mcp_servers.my_custom]
command = "/usr/local/bin/my-mcp"

# machine:codex-hooks begin
[hooks.state."/Users/dev/.codex/hooks.json:stop:0:0"]
trusted_hash = "sha256:abc123"

[marketplaces.openai-bundled]
source_type = "local"
source = "/Users/dev/.codex/.tmp/bundled-marketplaces/openai-bundled"

[marketplaces.openai-primary-runtime]
source_type = "local"
source = "/Users/dev/.cache/codex-runtimes/codex-primary-runtime"

[plugins."computer-use@openai-bundled"]
enabled = true

[plugins."unified-computer-use@openai-bundled"]
enabled = true

[plugins."pdf@openai-primary-runtime"]
enabled = true

[mcp_servers.node_repl]
args = []
command = "/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node_repl"

[mcp_servers.node_repl.env]
SKY_CUA_SERVICE_PATH = "/Users/dev/.codex/computer-use/Codex Computer Use.app"

[desktop]
conversationDetailMode = "STEPS_COMMANDS"
ambient-suggestions-enabled = true
# machine:codex-hooks end
`;

test("cleanCodexConfigToml removes only ChatGPT.app / Skydive injections and preserves user config", () => {
  const result = cleanCodexConfigToml(INFECTED_CONFIG);
  assert.equal(result.changed, true);
  assert.ok(result.removedItems.includes("notify (SkyComputerUseClient)"));
  assert.ok(result.removedItems.includes("[mcp_servers.node_repl]"));
  assert.ok(result.removedItems.includes("[mcp_servers.node_repl.env]"));
  assert.ok(result.removedItems.includes('[plugins."computer-use@openai-bundled"]'));
  assert.ok(result.removedItems.includes("[desktop]"));

  assert.match(result.cleaned, /model = "gpt-6\.3-astra"/);
  assert.match(result.cleaned, /\[projects\."\/Users\/dev\/code\/app"\]/);
  assert.match(result.cleaned, /\[mcp_servers\.my_custom\]/);
  assert.match(result.cleaned, /# machine:codex-hooks begin/);
  assert.match(result.cleaned, /trusted_hash = "sha256:abc123"/);
  assert.match(result.cleaned, /# machine:codex-hooks end/);

  assert.doesNotMatch(result.cleaned, /SkyComputerUseClient/);
  assert.doesNotMatch(result.cleaned, /node_repl/);
  assert.doesNotMatch(result.cleaned, /openai-bundled/);
  assert.doesNotMatch(result.cleaned, /openai-primary-runtime/);
  assert.doesNotMatch(result.cleaned, /\[desktop\]/);

  // Idempotent on second pass.
  const second = cleanCodexConfigToml(result.cleaned);
  assert.equal(second.changed, false);
  assert.equal(second.cleaned, result.cleaned);
  assert.deepEqual(second.removedItems, []);
});

test("cleanCodexConfigToml preserves custom non-Sky notify hooks", () => {
  const custom = `model = "gpt-6.3-astra"
notify = ["/usr/local/bin/terminal-notifier", "-message", "done"]
`;
  const result = cleanCodexConfigToml(custom);
  assert.equal(result.changed, false);
  assert.equal(result.cleaned, custom);
});

test("extractTrustedProjects returns all trusted project paths", () => {
  const projects = extractTrustedProjects(INFECTED_CONFIG);
  assert.deepEqual(projects, ["/Users/dev/code", "/Users/dev/code/app"]);
});
