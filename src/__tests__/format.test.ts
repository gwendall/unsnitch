import assert from "node:assert/strict";
import test from "node:test";
import {
  formatActionPlan,
  formatChecklist,
  formatExecutionResults,
  formatScanReport,
} from "../format.js";
import type { ScanReport } from "../types.js";

test("formatters produce clean ASCII output without ANSI when color is false", () => {
  const report: ScanReport = {
    scannedAt: "2026-12-18T15:00:00.000Z",
    platform: "darwin",
    homeDir: "/Users/dev",
    findings: [
      {
        id: "openai-remote-exec-server",
        rule: "openai-chatgpt-mac",
        severity: "critical",
        title: "Active ChatGPT cloud exec-server bridge",
        detail: "Bridge active.",
        evidence: ["pid 123: exec-server"],
        cleanable: true,
      },
    ],
    actions: [
      {
        kind: "stop-process",
        pid: 123,
        label: "Stop ChatGPT remote exec-server",
        command: "exec-server",
      },
    ],
    manualSteps: [
      {
        category: "macos",
        title: "Revoke Screen Recording",
        detail: "Turn off ChatGPT.",
      },
      {
        category: "cloud",
        title: "Purge Memory",
        detail: "Clear memories.",
        url: "https://chatgpt.com",
      },
    ],
  };

  const scanText = formatScanReport(report, false);
  assert.match(scanText, /\[CRITICAL\] Active ChatGPT cloud exec-server bridge/);
  assert.doesNotMatch(scanText, /\x1b\[/);
  assert.doesNotMatch(scanText, /[\u2013\u2014]/);

  const planText = formatActionPlan(report.actions, false);
  assert.match(planText, /Stop PID 123/);

  const resText = formatExecutionResults(
    [{ action: report.actions[0]!, status: "applied" }],
    false,
  );
  assert.match(resText, /\[OK\] Stop ChatGPT remote exec-server/);

  const checkText = formatChecklist(report.manualSteps, false);
  assert.match(checkText, /1\. macOS Privacy & Security/);
  assert.match(checkText, /2\. OpenAI Account & Connectors/);
});
