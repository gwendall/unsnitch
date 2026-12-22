/**
 * Pure privacy hardening helpers for Codex CLI (~/.codex/config.toml)
 * and ChatGPT desktop Remote Control state (~/.codex/.codex-global-state.json).
 */

export interface HardeningSetting {
  readonly section: string;
  readonly key: string;
  readonly value: string;
  readonly label: string;
}

export const CODEX_PRIVACY_SETTINGS: readonly HardeningSetting[] = [
  {
    section: "analytics",
    key: "enabled",
    value: "false",
    label: "[analytics] enabled = false (disable Codex CLI telemetry/analytics)",
  },
  {
    section: "feedback",
    key: "enabled",
    value: "false",
    label: "[feedback] enabled = false (disable Codex CLI feedback uploads)",
  },
  {
    section: "features",
    key: "computer_use",
    value: "false",
    label: "[features] computer_use = false (stop Codex CLI from recreating Codex Computer Use.app)",
  },
  {
    section: "features",
    key: "external_agent_memory_import",
    value: "false",
    label: "[features] external_agent_memory_import = false (stop importing memories from other agents)",
  },
  {
    section: "features",
    key: "memories",
    value: "false",
    label: "[features] memories = false (lock cross-session memory off)",
  },
];

export interface TomlHardeningResult {
  readonly changed: boolean;
  readonly hardened: string;
  readonly missingLabels: readonly string[];
  readonly appliedLabels: readonly string[];
}

function parseTableName(line: string): string | undefined {
  const trimmed = line.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]") || trimmed.startsWith("[[")) {
    return undefined;
  }
  return trimmed.slice(1, -1).trim();
}

function keyMatches(line: string, key: string): { readonly matched: boolean; readonly value?: string } {
  const re = new RegExp(`^\\s*${key}\\s*=\\s*([^#\\n]+?)(?:\\s*#.*)?$`);
  const match = re.exec(line);
  if (!match) return { matched: false };
  return { matched: true, value: (match[1] ?? "").trim() };
}

export function hardenCodexConfigToml(source: string): TomlHardeningResult {
  const normalized = source.replace(/\r\n/g, "\n");
  const lines = normalized.endsWith("\n")
    ? normalized.slice(0, -1).split("\n")
    : normalized.length === 0
      ? []
      : normalized.split("\n");

  // Locate every [section] range (start header line index -> exclusive end line index).
  const sectionRanges = new Map<string, { start: number; end: number }>();
  let currentSection: string | undefined;
  let currentStart = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();
    const table = parseTableName(line);
    if (table !== undefined || trimmed.startsWith("[[") || trimmed.startsWith("# machine:")) {
      if (currentSection !== undefined) {
        sectionRanges.set(currentSection, { start: currentStart, end: i });
        currentSection = undefined;
      }
      if (table !== undefined) {
        currentSection = table;
        currentStart = i;
      }
    }
  }
  if (currentSection !== undefined) {
    sectionRanges.set(currentSection, { start: currentStart, end: lines.length });
  }

  const missingLabels: string[] = [];
  const appliedLabels: string[] = [];
  const nextLines = [...lines];

  // Track keys to append to existing sections or new sections to create.
  const toAppendBySection = new Map<string, HardeningSetting[]>();

  for (const setting of CODEX_PRIVACY_SETTINGS) {
    const range = sectionRanges.get(setting.section);
    if (!range) {
      missingLabels.push(setting.label);
      const bucket = toAppendBySection.get(setting.section) ?? [];
      bucket.push(setting);
      toAppendBySection.set(setting.section, bucket);
      continue;
    }

    let foundIndex = -1;
    let alreadySet = false;
    for (let i = range.start + 1; i < range.end; i += 1) {
      const m = keyMatches(nextLines[i] ?? "", setting.key);
      if (m.matched) {
        foundIndex = i;
        alreadySet = m.value === setting.value;
        break;
      }
    }

    if (alreadySet) continue;

    missingLabels.push(setting.label);
    appliedLabels.push(setting.label);

    if (foundIndex >= 0) {
      nextLines[foundIndex] = `${setting.key} = ${setting.value}`;
    } else {
      const bucket = toAppendBySection.get(setting.section) ?? [];
      bucket.push(setting);
      toAppendBySection.set(setting.section, bucket);
    }
  }

  // Insert keys into existing sections from bottom to top so line offsets stay valid.
  const existingInserts: { index: number; entries: HardeningSetting[] }[] = [];
  const newSections: { section: string; entries: HardeningSetting[] }[] = [];

  for (const [section, entries] of toAppendBySection.entries()) {
    const range = sectionRanges.get(section);
    if (range) {
      let insertAt = range.end;
      while (insertAt > range.start + 1 && (nextLines[insertAt - 1] ?? "").trim() === "") {
        insertAt -= 1;
      }
      existingInserts.push({ index: insertAt, entries });
    } else {
      newSections.push({ section, entries });
    }
  }

  existingInserts.sort((a, b) => b.index - a.index);
  for (const ins of existingInserts) {
    const addedLines = ins.entries.map((e) => `${e.key} = ${e.value}`);
    nextLines.splice(ins.index, 0, ...addedLines);
    for (const e of ins.entries) {
      if (!appliedLabels.includes(e.label)) appliedLabels.push(e.label);
    }
  }

  if (newSections.length > 0) {
    const blockLines: string[] = [];
    for (const { section, entries } of newSections) {
      blockLines.push(`[${section}]`);
      for (const entry of entries) {
        blockLines.push(`${entry.key} = ${entry.value}`);
        if (!appliedLabels.includes(entry.label)) appliedLabels.push(entry.label);
      }
      blockLines.push("");
    }

    // Insert before `# machine:codex-hooks begin` if present so managed hooks remain at EOF.
    const hooksMarkerIdx = nextLines.findIndex((line) =>
      line.trim().startsWith("# machine:codex-hooks begin"),
    );
    if (hooksMarkerIdx >= 0) {
      const needsLeadingBlank =
        hooksMarkerIdx > 0 && (nextLines[hooksMarkerIdx - 1] ?? "").trim() !== "";
      nextLines.splice(
        hooksMarkerIdx,
        0,
        ...(needsLeadingBlank ? [""] : []),
        ...blockLines,
      );
    } else {
      if (nextLines.length > 0 && (nextLines[nextLines.length - 1] ?? "").trim() !== "") {
        nextLines.push("");
      }
      nextLines.push(...blockLines);
    }
  }

  // Trim trailing blank lines and terminate with a single newline.
  while (nextLines.length > 0 && (nextLines[nextLines.length - 1] ?? "").trim() === "") {
    nextLines.pop();
  }

  const changed = missingLabels.length > 0;
  const hardened = changed ? `${nextLines.join("\n")}\n` : source;
  return { changed, hardened, missingLabels, appliedLabels };
}

export interface GlobalStateCleanResult {
  readonly changed: boolean;
  readonly cleaned: string;
  readonly removedKeys: readonly string[];
}

function isRemoteControlStateKey(key: string): boolean {
  return (
    key === "electron-local-remote-control-installation-id" ||
    key === "electron-remote-control-catalog-ready" ||
    key === "electron-remote-control-config-migration-completed" ||
    key.startsWith("electron-account-remote-preference:")
  );
}

export function cleanCodexGlobalStateJson(source: string): GlobalStateCleanResult {
  try {
    const parsed = JSON.parse(source) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { changed: false, cleaned: source, removedKeys: [] };
    }
    const removedKeys: string[] = [];
    const next: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (isRemoteControlStateKey(key)) {
        removedKeys.push(key);
      } else {
        next[key] = value;
      }
    }
    if (removedKeys.length === 0) {
      return { changed: false, cleaned: source, removedKeys: [] };
    }
    return {
      changed: true,
      cleaned: `${JSON.stringify(next)}\n`,
      removedKeys,
    };
  } catch {
    return { changed: false, cleaned: source, removedKeys: [] };
  }
}
