import type {
  CleanAction,
  CleanOptions,
  Finding,
  ManualStep,
  ScanReport,
  Severity,
  SystemSnapshot,
  UnsnitchRule,
} from "./types.js";

const SEVERITY_ORDER: Readonly<Record<Severity, number>> = {
  critical: 0,
  high: 1,
  medium: 2,
  info: 3,
};

export const DEFAULT_CLEAN_OPTIONS: CleanOptions = {
  uninstallDesktop: false,
  removeSkysight: true,
  hardenConfig: true,
};

export function collectRulePaths(
  rules: readonly UnsnitchRule[],
  homeDir: string,
): { readonly inspect: readonly string[]; readonly readContent: readonly string[] } {
  const inspect = new Set<string>();
  const readContent = new Set<string>();
  for (const rule of rules) {
    for (const p of rule.inspectPaths(homeDir)) inspect.add(p);
    for (const p of rule.readContentPaths(homeDir)) readContent.add(p);
  }
  return {
    inspect: [...inspect],
    readContent: [...readContent],
  };
}

export function evaluateRules(
  rules: readonly UnsnitchRule[],
  snapshot: SystemSnapshot,
  options: CleanOptions = DEFAULT_CLEAN_OPTIONS,
  appFilter?: string,
): ScanReport {
  const findings: Finding[] = [];
  const actions: CleanAction[] = [];
  const manualSteps: ManualStep[] = [];
  const seenSteps = new Set<string>();

  for (const rule of rules) {
    const out = rule.evaluate(snapshot, options);
    findings.push(...out.findings);
    actions.push(...out.actions);
    for (const step of out.manualSteps) {
      const key = `${step.category}:${step.title}`;
      if (!seenSteps.has(key)) {
        seenSteps.add(key);
        manualSteps.push(step);
      }
    }
  }

  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return {
    scannedAt: snapshot.nowIso,
    platform: snapshot.platform,
    homeDir: snapshot.homeDir,
    ...(appFilter ? { appFilter } : {}),
    findings,
    actions,
    manualSteps,
  };
}
