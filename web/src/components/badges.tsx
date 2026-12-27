import {
  PRIVACY_GRADE_LABELS,
  type AppStatus,
  type AuditVerdict,
  type PrivacyGrade,
  type Severity,
} from "@/data/catalog";

const GRADE_STYLES: Readonly<
  Record<PrivacyGrade, { readonly chip: string; readonly pill: string }>
> = {
  A: {
    chip: "border-[#bbf7d0] bg-[#166534] text-[#ffffff]",
    pill: "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]",
  },
  B: {
    chip: "border-[#99f6e4] bg-[#0f766e] text-[#ffffff]",
    pill: "border-[#99f6e4] bg-[#f0fdfa] text-[#115e59]",
  },
  C: {
    chip: "border-[#fde68a] bg-[#a16207] text-[#ffffff]",
    pill: "border-[#fde68a] bg-[#fefce8] text-[#854d0e]",
  },
  D: {
    chip: "border-[#fed7aa] bg-[#c2410c] text-[#ffffff]",
    pill: "border-[#fed7aa] bg-[#fff7ed] text-[#9a3412]",
  },
  F: {
    chip: "border-[#fecaca] bg-[#991b1b] text-[#ffffff]",
    pill: "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]",
  },
};

export function GradeBadge({
  grade,
  showLabel = true,
}: {
  readonly grade: PrivacyGrade;
  readonly showLabel?: boolean;
}) {
  const styles = GRADE_STYLES[grade];
  if (!showLabel) {
    return (
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded border font-mono text-xs font-semibold ${styles.chip}`}
      >
        {grade}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide ${styles.pill}`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-sm text-xs font-semibold ${styles.chip}`}
      >
        {grade}
      </span>
      <span>{PRIVACY_GRADE_LABELS[grade]}</span>
    </span>
  );
}

export function StatusBadge({
  status,
  verdict,
  grade,
}: {
  readonly status: AppStatus;
  readonly verdict?: AuditVerdict;
  readonly grade?: PrivacyGrade;
}) {
  if (status === "queued") {
    return (
      <span className="inline-flex items-center rounded-md border border-[#e5e5e5] bg-[#f5f5f5] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#525252]">
        Queued
      </span>
    );
  }
  if (grade) {
    return <GradeBadge grade={grade} />;
  }
  if (verdict === "clean") {
    return <GradeBadge grade="A" />;
  }
  if (verdict === "moderate-exposure") {
    return <GradeBadge grade="C" />;
  }
  return <GradeBadge grade="D" />;
}

export function SeverityBadge({ severity }: { readonly severity: Severity }) {
  switch (severity) {
    case "critical":
      return (
        <span className="inline-flex items-center rounded-md border border-[#fecaca] bg-[#fef2f2] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#991b1b]">
          Critical
        </span>
      );
    case "high":
      return (
        <span className="inline-flex items-center rounded-md border border-[#fed7aa] bg-[#fff7ed] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#9a3412]">
          High
        </span>
      );
    case "medium":
      return (
        <span className="inline-flex items-center rounded-md border border-[#fde68a] bg-[#fefce8] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#854d0e]">
          Medium
        </span>
      );
    case "info":
      return (
        <span className="inline-flex items-center rounded-md border border-[#e5e5e5] bg-[#f5f5f5] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#525252]">
          Info
        </span>
      );
  }
}
