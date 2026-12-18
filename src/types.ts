export type Severity = "critical" | "high" | "medium" | "info";

export interface ProcessEntry {
  readonly pid: number;
  readonly command: string;
}

export interface FileEntry {
  readonly path: string;
  readonly exists: boolean;
  readonly isDirectory: boolean;
  readonly sizeBytes?: number;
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

export interface CleanOptions {
  readonly uninstallDesktop: boolean;
  readonly removeSkysight: boolean;
}

export interface ScanReport {
  readonly scannedAt: string;
  readonly platform: string;
  readonly homeDir: string;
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
  readonly name: string;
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
