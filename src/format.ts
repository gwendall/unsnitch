import {
  APP_CATEGORY_LABELS,
  PRIVACY_GRADE_LABELS,
  type ActionExecutionResult,
  type AppProfile,
  type CleanAction,
  type Finding,
  type ManualStep,
  type PrivacyGrade,
  type ScanReport,
  type Severity,
} from "./types.js";

interface Colors {
  readonly bold: (s: string) => string;
  readonly dim: (s: string) => string;
  readonly red: (s: string) => string;
  readonly yellow: (s: string) => string;
  readonly cyan: (s: string) => string;
  readonly green: (s: string) => string;
}

function makeColors(enabled: boolean): Colors {
  if (!enabled) {
    const id = (s: string) => s;
    return { bold: id, dim: id, red: id, yellow: id, cyan: id, green: id };
  }
  return {
    bold: (s) => `\x1b[1m${s}\x1b[0m`,
    dim: (s) => `\x1b[2m${s}\x1b[0m`,
    red: (s) => `\x1b[31m${s}\x1b[0m`,
    yellow: (s) => `\x1b[33m${s}\x1b[0m`,
    cyan: (s) => `\x1b[36m${s}\x1b[0m`,
    green: (s) => `\x1b[32m${s}\x1b[0m`,
  };
}

function severityBadge(severity: Severity, c: Colors): string {
  switch (severity) {
    case "critical":
      return c.red("[CRITICAL]");
    case "high":
      return c.red("[HIGH]");
    case "medium":
      return c.yellow("[MEDIUM]");
    case "info":
      return c.cyan("[INFO]");
  }
}

function formatFinding(finding: Finding, c: Colors): string {
  const lines: string[] = [];
  lines.push(`${severityBadge(finding.severity, c)} ${c.bold(finding.title)}`);
  lines.push(`  ${finding.detail}`);
  const maxEvidence = 6;
  for (const item of finding.evidence.slice(0, maxEvidence)) {
    const clipped = item.length > 120 ? `${item.slice(0, 117)}...` : item;
    lines.push(`  ${c.dim(`- ${clipped}`)}`);
  }
  if (finding.evidence.length > maxEvidence) {
    lines.push(`  ${c.dim(`- ... and ${finding.evidence.length - maxEvidence} more`)}`);
  }
  return lines.join("\n");
}

function formatAction(action: CleanAction, c: Colors): string {
  if (action.kind === "stop-process") {
    return `- Stop PID ${action.pid}: ${action.label}`;
  }
  if (action.kind === "rewrite-file") {
    const details = action.removedSummary.map((item) => `    ${c.dim(item)}`).join("\n");
    return `- Rewrite ${action.path} (backup first, chmod 600): ${action.label}\n${details}`;
  }
  return `- Remove ${action.path}: ${action.label}`;
}

export function formatScanReport(report: ScanReport, color: boolean): string {
  const c = makeColors(color);
  const lines: string[] = [];
  const scope = report.appFilter ? ` app=${report.appFilter}` : "";
  lines.push(c.bold("unsnitch scan (read-only)"));
  lines.push(c.dim(`host=${report.platform} home=${report.homeDir}${scope}`));
  lines.push("");

  const actionable = report.findings.filter((f) => f.severity !== "info");
  if (report.findings.length === 0) {
    lines.push(c.green("No audited AI bridge or config injection artifacts found."));
    return lines.join("\n");
  }

  for (const finding of report.findings) {
    lines.push(formatFinding(finding, c));
    lines.push("");
  }

  if (report.actions.length > 0) {
    lines.push(c.bold(`Planned local cleanup (${report.actions.length} actions):`));
    for (const action of report.actions) {
      lines.push(formatAction(action, c));
    }
    lines.push("");
    lines.push(`Run ${c.bold("unsnitch clean --dry-run")} to preview, or ${c.bold("unsnitch clean --yes")} to apply.`);
  } else if (actionable.length === 0) {
    lines.push(c.green("No active bridges or config injections detected."));
  }

  lines.push(`Run ${c.bold("unsnitch checklist")} for macOS Privacy and cloud account steps.`);
  return lines.join("\n");
}

export function formatActionPlan(actions: readonly CleanAction[], color: boolean): string {
  const c = makeColors(color);
  if (actions.length === 0) {
    return c.green("Nothing to clean locally.");
  }
  const lines: string[] = [c.bold(`Cleanup plan (${actions.length} actions):`)];
  for (const action of actions) {
    lines.push(formatAction(action, c));
  }
  return lines.join("\n");
}

export function formatExecutionResults(
  results: readonly ActionExecutionResult[],
  color: boolean,
): string {
  const c = makeColors(color);
  const lines: string[] = [c.bold("Cleanup results:")];
  for (const res of results) {
    const tag =
      res.status === "applied"
        ? c.green("[OK]")
        : res.status === "skipped"
          ? c.yellow("[SKIP]")
          : c.red("[FAIL]");
    const extra = res.backupPath
      ? ` (backup: ${res.backupPath})`
      : res.error
        ? ` (${res.error})`
        : "";
    lines.push(`${tag} ${res.action.label}${extra}`);
  }
  return lines.join("\n");
}

export function formatChecklist(steps: readonly ManualStep[], color: boolean): string {
  const c = makeColors(color);
  const macSteps = steps.filter((s) => s.category === "macos");
  const cloudSteps = steps.filter((s) => s.category === "cloud");
  const lines: string[] = [c.bold("Manual checklist (cannot be automated safely by a CLI):")];

  if (macSteps.length > 0) {
    lines.push("");
    lines.push(c.bold("1. macOS Privacy & Security"));
    for (const step of macSteps) {
      lines.push(`- ${c.bold(step.title)}: ${step.detail}`);
    }
  }

  if (cloudSteps.length > 0) {
    lines.push("");
    lines.push(c.bold("2. Cloud Account & Connectors"));
    for (const step of cloudSteps) {
      const link = step.url ? ` (${step.url})` : "";
      lines.push(`- ${c.bold(step.title)}: ${step.detail}${link}`);
    }
  }

  return lines.join("\n");
}

function gradeBadge(grade: PrivacyGrade | undefined, c: Colors): string {
  if (!grade) return c.green("[AUDITED]");
  const label = `[${grade} ${PRIVACY_GRADE_LABELS[grade].toUpperCase()}]`;
  switch (grade) {
    case "A":
    case "B":
      return c.green(label);
    case "C":
      return c.yellow(label);
    case "D":
    case "F":
      return c.red(label);
  }
}

export function formatAppList(apps: readonly AppProfile[], color: boolean): string {
  const c = makeColors(color);
  const lines: string[] = [c.bold("unsnitch app registry")];
  lines.push("");

  const audited = apps.filter((a) => a.status === "audited");
  const queued = apps.filter((a) => a.status === "queued");

  lines.push(c.bold(`Audited (${audited.length}):`));
  for (const app of audited) {
    const cat = APP_CATEGORY_LABELS[app.category];
    const cleanNote = app.hardenedGrade ? ` (after clean: ${app.hardenedGrade})` : "";
    lines.push(
      `- ${gradeBadge(app.grade, c)} ${c.bold(app.slug)} (${app.vendor} - ${app.name}) [${cat}]${cleanNote}`,
    );
    lines.push(`  ${c.dim(app.tagline)}`);
  }

  if (queued.length > 0) {
    lines.push("");
    lines.push(c.bold(`Queued for field audit (${queued.length}):`));
    for (const app of queued) {
      const cat = APP_CATEGORY_LABELS[app.category];
      lines.push(
        `- ${c.yellow("[QUEUED]")} ${c.bold(app.slug)} (${app.vendor} - ${app.name}) [${cat}]`,
      );
      lines.push(`  ${c.dim(app.tagline)}`);
    }
  }

  lines.push("");
  lines.push("Run `unsnitch scan --app <slug>` to audit a single app.");
  return lines.join("\n");
}
