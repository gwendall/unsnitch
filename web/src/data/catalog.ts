import rawCatalog from "./catalog.generated.json";

export type Severity = "critical" | "high" | "medium" | "info";
export type AppStatus = "audited" | "queued";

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
  readonly category: string;
  readonly status: AppStatus;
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
