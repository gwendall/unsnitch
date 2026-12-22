import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { openaiChatGptCodexRule as openaiChatGptMacRule } from "../apps/openai-chatgpt-codex/rule.js";
import type { FileEntry, SystemSnapshot } from "../types.js";

function makeSnapshot(
  homeDir: string,
  overrides: Partial<SystemSnapshot> = {},
): SystemSnapshot {
  return {
    homeDir,
    platform: "darwin",
    nowIso: "2026-12-18T15:00:00.000Z",
    processes: [],
    files: {},
    ...overrides,
  };
}

test("openaiChatGptMacRule flags remote exec-server and ignores standalone Homebrew Codex CLI", () => {
  const home = "/Users/dev";
  const snapshot = makeSnapshot(home, {
    processes: [
      {
        pid: 37594,
        command:
          "/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex exec-server --remote https://codex-cloud-environments.chatgpt.com/api --environment-id ccarenv_123",
      },
      {
        pid: 37592,
        command:
          "/Users/dev/.codex/computer-use/Codex Computer Use.app/Contents/MacOS/SkyComputerUseService",
      },
      {
        pid: 10485,
        command: "/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node_repl",
      },
      {
        pid: 10357,
        command:
          "/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex resume abc",
      },
    ],
  });

  const out = openaiChatGptMacRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });

  const ids = out.findings.map((f) => f.id);
  assert.ok(ids.includes("openai-remote-exec-server"));
  assert.ok(ids.includes("openai-sky-service-running"));
  assert.ok(ids.includes("openai-node-repl-running"));

  const stoppedPids = out.actions
    .filter((a) => a.kind === "stop-process")
    .map((a) => a.pid);
  assert.deepEqual(stoppedPids.sort((a, b) => a - b), [10485, 37592, 37594]);
  assert.ok(!stoppedPids.includes(10357), "Must never stop standalone Homebrew codex CLI");
});

test("openaiChatGptMacRule plans skysight, helper, and opt-in desktop uninstall cleanly", () => {
  const home = "/Users/dev";
  const files: Record<string, FileEntry> = {
    [path.join(home, ".codex", "memories", "extensions", "skysight")]: {
      path: path.join(home, ".codex", "memories", "extensions", "skysight"),
      exists: true,
      isDirectory: true,
    },
    [path.join(home, ".codex", "computer-use")]: {
      path: path.join(home, ".codex", "computer-use"),
      exists: true,
      isDirectory: true,
    },
    [path.join(home, ".codex", ".codex-global-state.json")]: {
      path: path.join(home, ".codex", ".codex-global-state.json"),
      exists: true,
      isDirectory: false,
      content: JSON.stringify({
        "electron-local-remote-control-installation-id": "inst-1",
        "electron-remote-control-catalog-ready": true,
      }),
    },
    "/Applications/ChatGPT.app": {
      path: "/Applications/ChatGPT.app",
      exists: true,
      isDirectory: true,
    },
    [path.join(home, "Library", "Application Support", "Codex")]: {
      path: path.join(home, "Library", "Application Support", "Codex"),
      exists: true,
      isDirectory: true,
    },
  };

  const snapshot = makeSnapshot(home, { files });

  const defaultOut = openaiChatGptMacRule.evaluate(snapshot, {
    uninstallDesktop: false,
    removeSkysight: true,
    hardenConfig: true,
  });
  const defaultRemovals = defaultOut.actions
    .filter((a) => a.kind === "remove-path")
    .map((a) => a.path);
  assert.ok(defaultRemovals.includes(path.join(home, ".codex", "computer-use")));
  assert.ok(defaultRemovals.includes(path.join(home, ".codex", "memories", "extensions", "skysight")));
  assert.ok(!defaultRemovals.includes("/Applications/ChatGPT.app"));
  assert.ok(defaultOut.findings.some((f) => f.id === "openai-remote-control-state"));

  const uninstallOut = openaiChatGptMacRule.evaluate(snapshot, {
    uninstallDesktop: true,
    removeSkysight: true,
    hardenConfig: true,
  });
  const uninstallRemovals = uninstallOut.actions
    .filter((a) => a.kind === "remove-path")
    .map((a) => a.path);
  assert.ok(uninstallRemovals.includes("/Applications/ChatGPT.app"));
  assert.ok(uninstallRemovals.includes(path.join(home, "Library", "Application Support", "Codex")));
});
