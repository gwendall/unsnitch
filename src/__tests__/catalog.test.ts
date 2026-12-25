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
  assert.ok((openai?.surfaces.length ?? 0) >= 4);

  const grok = getAppBySlug("grok-bot");
  assert.equal(grok?.status, "audited");
  assert.ok((grok?.surfaces.length ?? 0) >= 4);

  const claude = getAppBySlug("claude-code");
  assert.equal(claude?.status, "queued");
  assert.equal(claude?.surfaces.length, 0);
});

test("getRulesForApp filters audited rules and reports queued or unknown slugs cleanly", () => {
  assert.equal(getRulesForApp().rules.length, 2);
  assert.equal(getRulesForApp("openai-chatgpt-codex").rules.length, 1);
  assert.equal(getRulesForApp("grok-bot").rules.length, 1);

  const queued = getRulesForApp("claude-code");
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

  const queuedRes = spawnSync(process.execPath, [CLI_PATH, "scan", "--app", "claude-code"], {
    encoding: "utf8",
  });
  assert.equal(queuedRes.status, 1);
  assert.match(queuedRes.stderr, /queued for field audit/);
});
