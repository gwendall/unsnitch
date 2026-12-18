"use client";

import Link from "next/link";
import { useState } from "react";
import type { AppProfile } from "@/data/catalog";
import { StatusBadge } from "./badges";

type FilterTab = "all" | "audited" | "queued";

interface AppDirectoryProps {
  readonly apps: readonly AppProfile[];
}

export function AppDirectory({ apps }: AppDirectoryProps) {
  const [tab, setTab] = useState<FilterTab>("all");

  const auditedCount = apps.filter((a) => a.status === "audited").length;
  const queuedCount = apps.filter((a) => a.status === "queued").length;

  const filtered =
    tab === "all" ? apps : apps.filter((app) => app.status === tab);

  const tabs: readonly { readonly id: FilterTab; readonly label: string }[] = [
    { id: "all", label: `All (${apps.length})` },
    { id: "audited", label: `Audited (${auditedCount})` },
    { id: "queued", label: `Queued (${queuedCount})` },
  ];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Filter applications by audit status"
        className="flex items-center gap-6 border-b border-[#e5e5e5]"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                active
                  ? "border-[#0a0a0a] text-[#0a0a0a]"
                  : "border-transparent text-[#525252] hover:text-[#0a0a0a]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-[#e5e5e5] bg-[#ffffff]">
        <div className="hidden grid-cols-12 gap-4 border-b border-[#e5e5e5] bg-[#fafafa] px-5 py-3 text-xs font-medium uppercase tracking-wide text-[#525252] md:grid">
          <div className="col-span-4">Application</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-4">What we check</div>
          <div className="col-span-2 text-right">Dossier</div>
        </div>

        <ul className="divide-y divide-[#e5e5e5]">
          {filtered.map((app) => (
            <li key={app.slug}>
              <Link
                href={`/apps/${app.slug}`}
                className="grid grid-cols-1 gap-3 px-4 py-4 transition-colors hover:bg-[#fafafa] sm:px-5 md:grid-cols-12 md:items-center md:gap-4"
              >
                <div className="md:col-span-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 md:block">
                    <span className="text-base font-medium text-[#0a0a0a]">
                      {app.name}
                    </span>
                    <span className="md:hidden">
                      <StatusBadge status={app.status} />
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#525252]">
                    {app.vendor} / {app.slug}
                  </div>
                </div>

                <div className="hidden md:col-span-2 md:block">
                  <StatusBadge status={app.status} />
                </div>

                <div className="text-sm text-[#525252] md:col-span-4">
                  {app.tagline}
                </div>

                <div className="flex items-center justify-between text-sm font-medium text-[#0a0a0a] md:col-span-2 md:justify-end">
                  <span className="font-mono text-xs text-[#525252] md:hidden">
                    {app.platforms.join(", ")}
                  </span>
                  <span>{app.status === "audited" ? "View audit" : "View scope"}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
