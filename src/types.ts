export type Severity = "critical" | "high" | "medium" | "info";
export type AppStatus = "audited" | "queued";
export type AppCategory =
  | "coding-agents"
  | "agent-wrappers"
  | "ai-editors"
  | "ai-desktop-context";
export type AuditVerdict = "high-exposure" | "moderate-exposure" | "clean";

export const APP_CATEGORY_LABELS: Readonly<Record<AppCategory, string>> = {
  "coding-agents": "Coding Agents",
  "agent-wrappers": "Agent Wrappers",
  "ai-editors": "AI Editors",
  "ai-desktop-context": "Browsers & Context",
};

export interface ProcessEntry {
  readonly pid: number;
  readonly command: string;
}

export interface FileEntry {
  readonly path: string;
  readonly exists: boolean;
  readonly isDirectory: boolean;
  readonly sizeBytes?: number;
  readonly mode?: number;
  readonly content?: string;
}

export interface SystemSnapshot {
  readonly homeDir: string;
  readonly platform: string;
  readonly nowIso: string;
  readonly processes: readonly ProcessEntry[];
  readonly files: Readonly<Record<string, FileEntry>>;
}

export interface Finding {
  readonly id: string;
  readonly rule: string;
  readonly severity: Severity;
  readonly title: string;
  readonly detail: string;
  readonly evidence: readonly string[];
  readonly cleanable: boolean;
  readonly requiresDesktopUninstall?: boolean;
}

export type CleanAction =
  | {
      readonly kind: "stop-process";
      readonly pid: number;
      readonly label: string;
      readonly command: string;
    }
  | {
      readonly kind: "rewrite-file";
      readonly path: string;
      readonly label: string;
      readonly before: string;
      readonly after: string;
      readonly removedSummary: readonly string[];
      readonly backup: boolean;
      readonly mode: number;
    }
  | {
      readonly kind: "remove-path";
      readonly path: string;
      readonly label: string;
      readonly recursive: boolean;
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

export interface CatalogData {
  readonly schemaVersion: 1;
  readonly generatedFrom: string;
  readonly apps: readonly AppProfile[];
}

export interface CleanOptions {
  readonly uninstallDesktop: boolean;
  readonly removeSkysight: boolean;
  readonly hardenConfig: boolean;
}

export interface ScanReport {
  readonly scannedAt: string;
  readonly platform: string;
  readonly homeDir: string;
  readonly appFilter?: string;
  readonly findings: readonly Finding[];
  readonly actions: readonly CleanAction[];
  readonly manualSteps: readonly ManualStep[];
}

export interface ActionExecutionResult {
  readonly action: CleanAction;
  readonly status: "applied" | "skipped" | "failed";
  readonly backupPath?: string;
  readonly error?: string;
}

export interface UnsnitchRule {
  readonly id: string;
  readonly app: AppProfile;
  readonly inspectPaths: (homeDir: string) => readonly string[];
  readonly readContentPaths: (homeDir: string) => readonly string[];
  readonly evaluate: (
    snapshot: SystemSnapshot,
    options: CleanOptions,
  ) => {
    readonly findings: readonly Finding[];
    readonly actions: readonly CleanAction[];
    readonly manualSteps: readonly ManualStep[];
  };
}
