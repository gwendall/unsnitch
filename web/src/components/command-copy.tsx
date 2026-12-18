"use client";

import { useState } from "react";

interface CommandCopyProps {
  readonly command: string;
  readonly label?: string;
}

export function CommandCopy({ command, label }: CommandCopyProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-lg border border-[#262626] bg-[#111111] text-[#f5f5f5]">
      {label ? (
        <div className="border-b border-[#262626] px-4 py-2 font-mono text-xs text-[#a3a3a3]">
          {label}
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <pre className="code-scroll min-w-0 flex-1 overflow-x-auto font-mono text-sm leading-6">
          <code>
            <span className="select-none text-[#737373]">$ </span>
            <span className="text-[#fafafa]">{command}</span>
          </code>
        </pre>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy command: ${command}`}
          className="shrink-0 rounded-md border border-[#333333] bg-[#1c1c1c] px-3 py-1.5 font-mono text-xs font-medium text-[#e5e5e5] transition-colors hover:border-[#525252] hover:bg-[#262626] hover:text-[#ffffff]"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
