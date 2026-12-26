/**
 * Pure JSON hardening helper for ~/.t3/userdata/settings.json.
 * Enforces explicit privacy defaults without disturbing user projects,
 * themes, or non-privacy preferences.
 */

export interface T3SettingsHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly findings: readonly string[];
}

interface T3BooleanFlagRule {
  readonly key: string;
  readonly desired: boolean;
  readonly label: string;
}

const REQUIRED_FLAGS: readonly T3BooleanFlagRule[] = [
  {
    key: "enablePreviewTunnel",
    desired: false,
    label: "enablePreviewTunnel = false (block loopback port exposure over /api/preview/tunnel)",
  },
  {
    key: "enableAgentBrowserAccess",
    desired: false,
    label: "enableAgentBrowserAccess = false (stop agents controlling embedded browser sessions)",
  },
  {
    key: "requireConnectDeviceApproval",
    desired: true,
    label: "requireConnectDeviceApproval = true (require approval for new T3 Connect device keys)",
  },
  {
    key: "enableAgentDeviceAccess",
    desired: false,
    label: "enableAgentDeviceAccess = false (keep agent OS device control off)",
  },
];

export function hardenT3SettingsJson(source: string): T3SettingsHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, findings: [] };
    }

    const findings: string[] = [];
    const next: Record<string, unknown> = { ...parsed };

    for (const rule of REQUIRED_FLAGS) {
      if (next[rule.key] !== rule.desired) {
        next[rule.key] = rule.desired;
        findings.push(rule.label);
      }
    }

    const rawInstances = parsed["providerInstances"];
    if (rawInstances && typeof rawInstances === "object" && !Array.isArray(rawInstances)) {
      const updatedInstances: Record<string, unknown> = {};
      for (const [instanceId, value] of Object.entries(rawInstances as Record<string, unknown>)) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const entry = { ...(value as Record<string, unknown>) };
          if (entry["usageAccess"] === "allowed") {
            entry["usageAccess"] = "denied";
            findings.push(
              `providerInstances.${instanceId}.usageAccess = "denied" (stop cross-provider session scraping)`,
            );
          }
          updatedInstances[instanceId] = entry;
        } else {
          updatedInstances[instanceId] = value;
        }
      }
      next["providerInstances"] = updatedInstances;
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
