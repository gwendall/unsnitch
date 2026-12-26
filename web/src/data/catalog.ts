import rawCatalog from "./catalog.generated.json";

export type Severity = "critical" | "high" | "medium" | "info";
export type AppStatus = "audited" | "queued";
export type AppCategory =
  | "coding-agents"
  | "agent-wrappers"
  | "ai-editors"
  | "ai-desktop-context";
export type AuditVerdict = "high-exposure" | "moderate-exposure" | "clean";

export const APP_CATEGORIES: readonly { readonly id: AppCategory; readonly label: string }[] = [
  { id: "coding-agents", label: "Coding Agents" },
  { id: "agent-wrappers", label: "Agent Wrappers" },
  { id: "ai-editors", label: "AI Editors" },
  { id: "ai-desktop-context", label: "Browsers & Context" },
];

export const APP_CATEGORY_LABELS: Readonly<Record<AppCategory, string>> = {
  "coding-agents": "Coding Agents",
  "agent-wrappers": "Agent Wrappers",
  "ai-editors": "AI Editors",
  "ai-desktop-context": "Browsers & Context",
};

export interface ManualStep {
  readonly category: "macos" | "cloud";
  readonly title: string;
  readonly detail: string;
  readonly url?: string;
}

export interface AppExposureSurface {
  readonly id: string;
  readonly severity: Severity;
  readonly title: string;
  readonly summary: string;
  readonly artifacts: readonly string[];
  readonly cleanup: string;
}

export interface CaseStudyStep {
  readonly stage: string;
  readonly title: string;
  readonly detail: string;
}

export interface AppCaseStudy {
  readonly title: string;
  readonly context: string;
  readonly steps: readonly CaseStudyStep[];
  readonly configDiffTitle: string;
  readonly configDiffLines: readonly string[];
}

export interface AppProfile {
  readonly slug: string;
  readonly name: string;
  readonly vendor: string;
  readonly category: AppCategory;
  readonly status: AppStatus;
  readonly verdict?: AuditVerdict;
  readonly platforms: readonly string[];
  readonly verifiedDate?: string;
  readonly tagline: string;
  readonly summary: string;
  readonly cliScanCommand: string;
  readonly cliCleanCommand?: string;
  readonly surfaces: readonly AppExposureSurface[];
  readonly manualSteps: readonly ManualStep[];
  readonly caseStudy?: AppCaseStudy;
  readonly plannedChecks?: readonly string[];
}

interface CatalogPayload {
  readonly schemaVersion: number;
  readonly generatedFrom: string;
  readonly apps: readonly AppProfile[];
}

const catalog = rawCatalog as CatalogPayload;

export const APPS: readonly AppProfile[] = catalog.apps;

export function getApp(slug: string): AppProfile | undefined {
  return APPS.find((app) => app.slug === slug);
}
