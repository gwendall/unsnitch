"use client";

import { useState } from "react";
import { CommandCopy } from "./command-copy";

type RunnerTab = "github" | "curl" | "inspect";

interface RunnerOption {
  readonly id: RunnerTab;
  readonly label: string;
  readonly command: string;
  readonly note: string;
}

const RUNNERS: readonly RunnerOption[] = [
  {
    id: "github",
    label: "GitHub URL",
    command: "npx -y github:gwendall/unsnitch",
    note: "Runs the zero-dependency standalone bundle straight from GitHub. No npm registry needed.",
  },
  {
    id: "curl",
    label: "Direct URL",
    command: "curl -fsSL https://unsnitch.ai/run.sh | sh",
    note: "No npm or npx required (Node.js 20+ only). Pass args via sh -s -- clean --dry-run.",
  },
  {
    id: "inspect",
    label: "Inspect first",
    command: "curl -fsSL https://unsnitch.ai/unsnitch.mjs -o unsnitch.mjs && node unsnitch.mjs",
    note: "Download the single unminified ESM file, read every line, then run it locally.",
  },
];

export function RunSwitcher() {
  const [active, setActive] = useState<RunnerTab>("github");
  const current = RUNNERS.find((item) => item.id === active) ?? RUNNERS[0]!;

  return (
    <div className="max-w-2xl">
      <div
        role="tablist"
        aria-label="Choose how to run unsnitch without npm"
        className="flex items-center gap-5 border-b border-[#e5e5e5]"
      >
        {RUNNERS.map((item) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setActive(item.id)}
              className={`-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors ${
                selected
                  ? "border-[#0a0a0a] text-[#0a0a0a]"
                  : "border-transparent text-[#525252] hover:text-[#0a0a0a]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <CommandCopy command={current.command} />
      </div>
      <p className="mt-2.5 text-sm text-[#525252]">{current.note}</p>
    </div>
  );
}
