import type { AppStatus, AuditVerdict, Severity } from "@/data/catalog";

export function StatusBadge({
  status,
  verdict,
}: {
  readonly status: AppStatus;
  readonly verdict?: AuditVerdict;
}) {
  if (status === "queued") {
    return (
      <span className="inline-flex items-center rounded-md border border-[#e5e5e5] bg-[#f5f5f5] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#525252]">
        Queued
      </span>
    );
  }
  if (verdict === "high-exposure") {
    return (
      <span className="inline-flex items-center rounded-md border border-[#fecaca] bg-[#fef2f2] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#991b1b]">
        High exposure
      </span>
    );
  }
  if (verdict === "moderate-exposure") {
    return (
      <span className="inline-flex items-center rounded-md border border-[#fde68a] bg-[#fefce8] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#854d0e]">
        Moderate
      </span>
    );
  }
  if (verdict === "clean") {
    return (
      <span className="inline-flex items-center rounded-md border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#166534]">
        Clean
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-wide text-[#166534]">
      Audited
    </span>
  );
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
