import type { AppProfile, CatalogData, UnsnitchRule } from "../types.js";
import { claudeCodeRule } from "./claude-code/rule.js";
import { grokBotRule } from "./grok-bot/rule.js";
import { openaiChatGptCodexRule } from "./openai-chatgpt-codex/rule.js";
import { opencodeRule } from "./opencode/rule.js";
import { t3CodeRule } from "./t3-code/rule.js";
import { QUEUED_APPS } from "./upcoming.js";

export const AUDITED_RULES: readonly UnsnitchRule[] = [
  openaiChatGptCodexRule,
  grokBotRule,
  claudeCodeRule,
  t3CodeRule,
  opencodeRule,
];

export const ALL_APPS: readonly AppProfile[] = [
  ...AUDITED_RULES.map((rule) => rule.app),
  ...QUEUED_APPS,
];

export function getAppBySlug(slug: string): AppProfile | undefined {
  return ALL_APPS.find((app) => app.slug === slug);
}

export function getRulesForApp(slug?: string): {
  readonly rules: readonly UnsnitchRule[];
  readonly error?: string;
} {
  if (!slug) {
    return { rules: AUDITED_RULES };
  }
  const matched = AUDITED_RULES.filter((rule) => rule.id === slug);
  if (matched.length > 0) {
    return { rules: matched };
  }
  const queued = QUEUED_APPS.find((app) => app.slug === slug);
  if (queued) {
    return {
      rules: [],
      error: `App "${slug}" is queued for field audit and has no automated rule yet. See https://unsnitch.ai/apps/${slug} or open a PR.`,
    };
  }
  const known = ALL_APPS.map((a) => a.slug).join(", ");
  return {
    rules: [],
    error: `Unknown app "${slug}". Known apps: ${known}`,
  };
}

export function buildCatalogData(): CatalogData {
  return {
    schemaVersion: 1,
    generatedFrom: "src/apps/index.ts",
    apps: ALL_APPS,
  };
}
