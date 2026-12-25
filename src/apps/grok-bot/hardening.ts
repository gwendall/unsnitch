/**
 * Pure JSON hardening helpers for ~/.grokbot/settings.json and gate files.
 */

export interface GrokBotSettingsHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly findings: readonly string[];
}

const FALSE_BOOLEAN_KEYS: readonly { readonly key: string; readonly label: string }[] = [
  { key: "localEgressAllowed", label: "localEgressAllowed = false (block local egress)" },
  { key: "egressTunnelEnabled", label: "egressTunnelEnabled = false (disable egress tunnels)" },
  { key: "messagesEnabled", label: "messagesEnabled = false (disable Messages integration)" },
  { key: "messagesReadEnabled", label: "messagesReadEnabled = false (block Messages read)" },
  { key: "messagesSendEnabled", label: "messagesSendEnabled = false (block Messages send)" },
  { key: "macMailSendEnabled", label: "macMailSendEnabled = false (block Apple Mail send)" },
  { key: "webauthnProxyEnabled", label: "webauthnProxyEnabled = false (disable WebAuthn passkey proxy)" },
];

export function hardenGrokBotSettingsJson(source: string): GrokBotSettingsHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, findings: [] };
    }

    const next: Record<string, unknown> = { ...parsed };
    const findings: string[] = [];

    for (const item of FALSE_BOOLEAN_KEYS) {
      if (next[item.key] === true) {
        next[item.key] = false;
        findings.push(item.label);
      }
    }

    if (
      Array.isArray(next["egressTunnelCommittedBoxUrls"]) &&
      next["egressTunnelCommittedBoxUrls"].length > 0
    ) {
      findings.push(
        `egressTunnelCommittedBoxUrls = [] (cleared ${next["egressTunnelCommittedBoxUrls"].length} cloud VM WebSocket endpoint(s))`,
      );
      next["egressTunnelCommittedBoxUrls"] = [];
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

export interface GateCleanResult {
  readonly isOn: boolean;
  readonly cleaned: string;
}

export function disableGrokBotGateJson(source: string): GateCleanResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (parsed && typeof parsed === "object" && parsed["isOn"] === true) {
      return {
        isOn: true,
        cleaned: `${JSON.stringify({ ...parsed, isOn: false })}\n`,
      };
    }
    return { isOn: false, cleaned: source };
  } catch {
    return { isOn: false, cleaned: source };
  }
}

export function parsePositivePidFromJson(source: string): number | undefined {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    const pid = parsed["pid"];
    if (typeof pid === "number" && Number.isInteger(pid) && pid > 1) {
      return pid;
    }
    return undefined;
  } catch {
    return undefined;
  }
}
