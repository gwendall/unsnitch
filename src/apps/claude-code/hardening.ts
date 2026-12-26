/**
 * Pure JSON hardening helpers for ~/.claude/settings.json and ~/.claude.json.
 */

export interface ClaudePrivacyEnvVar {
  readonly key: string;
  readonly value: string;
  readonly label: string;
}

export const CLAUDE_PRIVACY_ENV_VARS: readonly ClaudePrivacyEnvVar[] = [
  {
    key: "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC",
    value: "1",
    label: "env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = \"1\" (master opt-out for non-essential outbound traffic)",
  },
  {
    key: "DISABLE_TELEMETRY",
    value: "1",
    label: "env.DISABLE_TELEMETRY = \"1\" (disable 1p usage telemetry events)",
  },
  {
    key: "DISABLE_ERROR_REPORTING",
    value: "1",
    label: "env.DISABLE_ERROR_REPORTING = \"1\" (disable crash/error report uploads)",
  },
  {
    key: "DISABLE_FEEDBACK_COMMAND",
    value: "1",
    label: "env.DISABLE_FEEDBACK_COMMAND = \"1\" (disable /feedback and /bug uploads)",
  },
  {
    key: "CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY",
    value: "1",
    label: "env.CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY = \"1\" (disable feedback surveys)",
  },
];

export interface ClaudeSettingsHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly missingLabels: readonly string[];
}

export function hardenClaudeSettingsJson(source: string): ClaudeSettingsHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, missingLabels: [] };
    }

    const existingEnv =
      parsed["env"] && typeof parsed["env"] === "object" && !Array.isArray(parsed["env"])
        ? { ...(parsed["env"] as Record<string, unknown>) }
        : {};

    const missingLabels: string[] = [];
    for (const item of CLAUDE_PRIVACY_ENV_VARS) {
      if (String(existingEnv[item.key] ?? "") !== item.value) {
        existingEnv[item.key] = item.value;
        missingLabels.push(item.label);
      }
    }

    if (missingLabels.length === 0) {
      return { changed: false, hardened: source, missingLabels: [] };
    }

    const next: Record<string, unknown> = {
      ...parsed,
      env: existingEnv,
    };

    return {
      changed: true,
      hardened: `${JSON.stringify(next, null, 2)}\n`,
      missingLabels,
    };
  } catch {
    return { changed: false, hardened: source, missingLabels: [] };
  }
}

export interface ClaudeStateHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly findings: readonly string[];
}

export function hardenClaudeStateJson(source: string): ClaudeStateHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, findings: [] };
    }

    const findings: string[] = [];
    const next: Record<string, unknown> = { ...parsed };

    if (next["claudeInChromeDefaultEnabled"] === true) {
      next["claudeInChromeDefaultEnabled"] = false;
      findings.push("claudeInChromeDefaultEnabled = false (stop defaulting Chrome bridge on)");
    }

    if (findings.length === 0) {
      return { changed: false, hardened: source, findings: [] };
    }

    return {
      changed: true,
      hardened: `${JSON.stringify(next, null, 2)}\n`,
      findings,
    };
  } catch {
    return { changed: false, hardened: source, findings: [] };
  }
}
