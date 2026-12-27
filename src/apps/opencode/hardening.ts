/**
 * Pure JSON hardening helpers for OpenCode opt-in exposure configs:
 * - ~/.config/opencode/service.json (OpenTunnel remote access, non-loopback host, wildcard CORS)
 * - ~/.config/opencode/opencode.json (auto session sharing)
 */

export interface OpenCodeHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly findings: readonly string[];
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export function hardenOpenCodeServiceJson(source: string): OpenCodeHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, findings: [] };
    }

    const findings: string[] = [];
    const next: Record<string, unknown> = { ...parsed };

    if (next["remote"] === true) {
      next["remote"] = false;
      findings.push("remote = false (disable OpenTunnel internet relay)");
    }
    if (next["remoteAccepted"] === true) {
      delete next["remoteAccepted"];
      findings.push("remove remoteAccepted (revoke prior internet-exposure consent)");
    }

    const host = next["hostname"];
    if (typeof host === "string" && host.trim() !== "" && !LOOPBACK_HOSTS.has(host.trim().toLowerCase())) {
      next["hostname"] = "127.0.0.1";
      findings.push(`hostname = "127.0.0.1" (was non-loopback "${host}")`);
    }

    const cors = next["cors"];
    if (Array.isArray(cors) && cors.some((origin) => origin === "*")) {
      next["cors"] = cors.filter((origin) => origin !== "*");
      findings.push('remove "*" wildcard from cors allowed origins');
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

export function hardenOpenCodeConfigJson(source: string): OpenCodeHardeningResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, hardened: source, findings: [] };
    }

    const findings: string[] = [];
    const next: Record<string, unknown> = { ...parsed };

    if (next["share"] === "auto") {
      next["share"] = "disabled";
      findings.push('share = "disabled" (was "auto", which auto-publishes sessions)');
    }
    if (next["autoshare"] === true) {
      next["autoshare"] = false;
      findings.push("autoshare = false (disable automatic session sharing)");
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

/**
 * Lightweight detection for opencode.jsonc (which may include comments).
 */
export function detectAutoShareInJsonc(source: string): readonly string[] {
  const findings: string[] = [];
  if (/"share"\s*:\s*"auto"/.test(source)) {
    findings.push('opencode.jsonc sets "share": "auto"');
  }
  if (/"autoshare"\s*:\s*true/.test(source)) {
    findings.push('opencode.jsonc sets "autoshare": true');
  }
  return findings;
}
