/**
 * Surgical, line-oriented cleaner for ~/.codex/config.toml.
 *
 * Removes only ChatGPT.app / Skydive / Computer Use injections while
 * preserving the user's model settings, trusted projects, TUI settings,
 * custom comments, and managed hook blocks (e.g. # machine:codex-hooks).
 */

export interface TomlCleanResult {
  readonly changed: boolean;
  readonly cleaned: string;
  readonly removedItems: readonly string[];
}

const REMOVED_TABLE_PATTERNS: readonly RegExp[] = [
  /^\[marketplaces\.openai-bundled\]$/,
  /^\[marketplaces\.openai-primary-runtime\]$/,
  /^\[plugins\."[^"]+@openai-bundled"\]$/,
  /^\[plugins\."[^"]+@openai-primary-runtime"\]$/,
  /^\[mcp_servers\.node_repl(?:\.[^\]]+)?\]$/,
  /^\[desktop(?:\.[^\]]+)?\]$/,
];

const SKY_NOTIFY_RE =
  /^\s*notify\s*=\s*\[[^\n]*(?:SkyComputerUseClient|Codex Computer Use\.app)[^\n]*\]\s*$/;

function isTableHeader(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("[") && trimmed.endsWith("]") && !trimmed.startsWith("[[");
}

function isArrayTableHeader(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("[[") && trimmed.endsWith("]]");
}

function isManagedMarkerComment(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("# machine:") || trimmed.startsWith("# end ");
}

function shouldRemoveTable(header: string): boolean {
  const trimmed = header.trim();
  return REMOVED_TABLE_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function cleanCodexConfigToml(source: string): TomlCleanResult {
  const normalized = source.replace(/\r\n/g, "\n");
  const hadTrailingNewline = normalized.endsWith("\n");
  const lines = hadTrailingNewline
    ? normalized.slice(0, -1).split("\n")
    : normalized.split("\n");

  const output: string[] = [];
  const removedItems: string[] = [];
  let skippingTable = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (isTableHeader(line) || isArrayTableHeader(line)) {
      if (isTableHeader(line) && shouldRemoveTable(line)) {
        skippingTable = true;
        removedItems.push(trimmed);
        continue;
      }
      skippingTable = false;
      output.push(line);
      continue;
    }

    if (skippingTable) {
      if (isManagedMarkerComment(line)) {
        skippingTable = false;
        while (output.length > 0 && output[output.length - 1]?.trim() === "") {
          output.pop();
        }
        output.push(line);
      }
      continue;
    }

    if (SKY_NOTIFY_RE.test(line)) {
      removedItems.push("notify (SkyComputerUseClient)");
      continue;
    }

    output.push(line);
  }

  // Collapse runs of more than one consecutive blank line left by removals.
  const collapsed: string[] = [];
  let blankRun = 0;
  for (const line of output) {
    if (line.trim() === "") {
      blankRun += 1;
      if (blankRun <= 1) collapsed.push("");
    } else {
      blankRun = 0;
      collapsed.push(line);
    }
  }

  while (collapsed.length > 0 && collapsed[collapsed.length - 1]?.trim() === "") {
    collapsed.pop();
  }

  const cleaned =
    collapsed.length === 0
      ? ""
      : `${collapsed.join("\n")}${hadTrailingNewline || collapsed.length > 0 ? "\n" : ""}`;

  const changed = removedItems.length > 0;
  return {
    changed,
    cleaned: changed ? cleaned : source,
    removedItems,
  };
}

export function extractTrustedProjects(source: string): readonly string[] {
  const projects: string[] = [];
  const re = /^\[projects\."([^"]+)"\]\s*$/gm;
  for (const match of source.matchAll(re)) {
    const projectPath = match[1];
    if (projectPath) projects.push(projectPath);
  }
  return projects;
}
