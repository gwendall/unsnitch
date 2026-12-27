import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { ALL_APPS, buildCatalogData, getAppBySlug, getRulesForApp } from "../apps/index.js";

const CLI_PATH = path.resolve("dist/cli.js");

test("app catalog exposes audited OpenAI rule and queued apps with unique slugs", () => {
  const catalog = buildCatalogData();
  assert.equal(catalog.schemaVersion, 1);
  assert.ok(catalog.apps.length >= 5);

  const slugs = new Set(catalog.apps.map((a) => a.slug));
  assert.equal(slugs.size, catalog.apps.length);

  const openai = getAppBySlug("openai-chatgpt-codex");
  assert.equal(openai?.status, "audited");
  assert.equal(openai?.grade, "F");
  assert.equal(openai?.hardenedGrade, "B");
  assert.ok((openai?.surfaces.length ?? 0) >= 4);

  const grok = getAppBySlug("grok-bot");
  assert.equal(grok?.status, "audited");
  assert.equal(grok?.grade, "F");
  assert.equal(grok?.hardenedGrade, "B");
  assert.ok((grok?.surfaces.length ?? 0) >= 4);

  const claude = getAppBySlug("claude-code");
  assert.equal(claude?.status, "audited");
  assert.equal(claude?.category, "coding-agents");
  assert.equal(claude?.verdict, "high-exposure");
  assert.equal(claude?.grade, "D");
  assert.equal(claude?.hardenedGrade, "A");
  assert.ok((claude?.surfaces.length ?? 0) >= 4);

  const t3 = getAppBySlug("t3-code");
  assert.equal(t3?.status, "audited");
  assert.equal(t3?.category, "agent-wrappers");
  assert.equal(t3?.verdict, "high-exposure");
  assert.equal(t3?.grade, "D");
  assert.equal(t3?.hardenedGrade, "B");
  assert.ok((t3?.surfaces.length ?? 0) >= 4);

  const opencode = getAppBySlug("opencode");
  assert.equal(opencode?.status, "audited");
  assert.equal(opencode?.category, "coding-agents");
  assert.equal(opencode?.verdict, "clean");
  assert.equal(opencode?.grade, "A");
  assert.ok((opencode?.surfaces.length ?? 0) >= 3);

  const cursor = getAppBySlug("cursor");
  assert.equal(cursor?.status, "queued");
  assert.equal(cursor?.category, "ai-editors");
  assert.equal(cursor?.surfaces.length, 0);
});

test("getRulesForApp filters audited rules and reports queued or unknown slugs cleanly", () => {
  assert.equal(getRulesForApp().rules.length, 5);
  assert.equal(getRulesForApp("openai-chatgpt-codex").rules.length, 1);
  assert.equal(getRulesForApp("grok-bot").rules.length, 1);
  assert.equal(getRulesForApp("claude-code").rules.length, 1);
  assert.equal(getRulesForApp("t3-code").rules.length, 1);
  assert.equal(getRulesForApp("opencode").rules.length, 1);

  const queued = getRulesForApp("cursor");
  assert.equal(queued.rules.length, 0);
  assert.match(queued.error ?? "", /queued for field audit/);

  const unknown = getRulesForApp("nonexistent-app");
  assert.equal(unknown.rules.length, 0);
  assert.match(unknown.error ?? "", /Unknown app/);
});

test("CLI list command outputs full app registry as JSON and rejects queued --app cleanly", () => {
  const listRes = spawnSync(process.execPath, [CLI_PATH, "list", "--json"], {
    encoding: "utf8",
  });
  assert.equal(listRes.status, 0, listRes.stderr);
  const parsed = JSON.parse(listRes.stdout) as { apps: { slug: string }[] };
  assert.equal(parsed.apps.length, ALL_APPS.length);

  const queuedRes = spawnSync(process.execPath, [CLI_PATH, "scan", "--app", "cursor"], {
    encoding: "utf8",
  });
  assert.equal(queuedRes.status, 1);
  assert.match(queuedRes.stderr, /queued for field audit/);
});
