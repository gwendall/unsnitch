import rawCatalog from "./catalog.generated.json";

export type Severity = "critical" | "high" | "medium" | "info";
export type AppStatus = "audited" | "queued";
export type AppCategory =
  | "coding-agents"
  | "agent-wrappers"
  | "ai-editors"
  | "ai-desktop-context";
export type AuditVerdict = "high-exposure" | "moderate-exposure" | "clean";
export type PrivacyGrade = "A" | "B" | "C" | "D" | "F";

export interface GradeRubricItem {
  readonly grade: PrivacyGrade;
  readonly label: string;
  readonly criteria: string;
}

export const PRIVACY_GRADE_LABELS: Readonly<Record<PrivacyGrade, string>> = {
  A: "Clean",
  B: "Low exposure",
  C: "Moderate",
  D: "High exposure",
  F: "Critical",
};

export const PRIVACY_GRADE_RUBRIC: readonly GradeRubricItem[] = [
  {
    grade: "A",
    label: "Clean",
    criteria:
      "Zero telemetry SDKs, zero hidden bridges or daemons, 0600 credential modes, and remote access strictly opt-in.",
  },
  {
    grade: "B",
    label: "Low exposure",
    criteria:
      "Local-first with minor opt-out hygiene (update/catalog pings or verbose logs), no remote bridges or cross-tool injections.",
  },
  {
    grade: "C",
    label: "Moderate",
    criteria:
      "Default-on telemetry or local context caches, with no persistent background bridge or cross-tool config injection.",
  },
  {
    grade: "D",
    label: "High exposure",
    criteria:
      "Persistent local bridge (Chrome native host, loopback preview tunnel), cross-provider scraping, or permissive 0666 auth tokens plus default telemetry.",
  },
  {
    grade: "F",
    label: "Critical",
    criteria:
      "Always-on cloud-to-local exec bridge or gateway daemon out of the box, or silent cross-tool config injection with Computer Use.",
  },
];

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
  readonly grade?: PrivacyGrade;
  readonly hardenedGrade?: PrivacyGrade;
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
