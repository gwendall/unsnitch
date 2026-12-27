import Link from "next/link";
import { AppDirectory } from "@/components/app-directory";
import { GradeBadge } from "@/components/badges";
import { CommandCopy } from "@/components/command-copy";
import { RunSwitcher } from "@/components/run-switcher";
import { TerminalDemo } from "@/components/terminal-demo";
import { APPS, PRIVACY_GRADE_RUBRIC } from "@/data/catalog";

const GUARANTEES: readonly { readonly title: string; readonly detail: string }[] = [
  {
    title: "Read-only by default",
    detail:
      "Running unsnitch only inspects processes, local configs, and helper paths. Nothing is modified until you pass clean --yes.",
  },
  {
    title: "Surgical edits with chmod 600 backups",
    detail:
      "Before touching any config file, unsnitch writes a timestamped backup with 0600 permissions, follows symlinks intact, and keeps your personal hooks and trusted repos.",
  },
  {
    title: "PID-only process cleanup",
    detail:
      "Stops only verified desktop bridge or helper PIDs. Never runs pattern-based kills and never touches standalone Homebrew Codex CLI sessions.",
  },
  {
    title: "Zero dependencies, runs straight from a URL",
    detail:
      "Distributed as a single unminified ESM file on GitHub and unsnitch.ai. No npm registry needed, zero network calls when executed.",
  },
];

export default function HomePage() {
  const auditedCount = APPS.filter((a) => a.status === "audited").length;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <section className="border-b border-[#e5e5e5] py-16 sm:py-24">
        <p className="font-mono text-sm text-[#525252]">
          Open-source privacy registry for AI-first software
        </p>
        <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight text-[#0a0a0a] sm:text-5xl">
          See what your AI tools touch. Cut the bridges.
        </h1>
        <p className="mt-6 max-w-prose text-pretty text-base leading-relaxed text-[#525252]">
          AI coding agents, agent wrappers, editors, and desktop assistants share config folders,
          open cloud tunnels, scrape sibling session logs, and ship default-on telemetry. unsnitch
          audits your machine offline and hardens them in one command - straight from a URL, no
          npm needed.
        </p>

        <div className="mt-8">
          <RunSwitcher />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#525252]">
          <span>Zero runtime dependencies</span>
          <span>100% offline execution</span>
          <span>MIT licensed</span>
          <Link
            href="/apps/openai-chatgpt-codex#case-study"
            className="font-medium text-[#0a0a0a] underline underline-offset-4 transition-colors hover:text-[#525252]"
          >
            Read the real Before / After case study
          </Link>
        </div>
      </section>

      <section id="apps" className="border-b border-[#e5e5e5] py-16 sm:py-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
              Application registry
            </h2>
            <p className="mt-2 max-w-prose text-pretty text-base text-[#525252]">
              Every app is field-audited on a live machine and graded A to F on its default
              installation posture. Currently {auditedCount} audited,{" "}
              {APPS.length - auditedCount} queued across 4 AI-first categories.
            </p>
          </div>
          <a
            href="https://github.com/gwendall/unsnitch/tree/main/src/apps"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-sm font-medium text-[#0a0a0a] underline underline-offset-4 transition-colors hover:text-[#525252]"
          >
            Add an app module on GitHub
          </a>
        </div>

        <div className="mt-8">
          <AppDirectory apps={APPS} />
        </div>

        <div id="rubric" className="mt-12 rounded-lg border border-[#e5e5e5] bg-[#ffffff]">
          <div className="border-b border-[#e5e5e5] bg-[#fafafa] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#0a0a0a]">
              Public grading rubric (default install posture)
            </h3>
            <p className="mt-0.5 text-xs text-[#525252]">
              Grades reflect out-of-the-box local behavior observed on a real machine, never
              marketing claims. Each dossier also notes the grade after running unsnitch clean.
            </p>
          </div>
          <dl className="divide-y divide-[#e5e5e5]">
            {PRIVACY_GRADE_RUBRIC.map((item) => (
              <div
                key={item.grade}
                className="grid grid-cols-1 gap-2 px-5 py-3 sm:grid-cols-12 sm:items-center sm:gap-4"
              >
                <dt className="sm:col-span-3">
                  <GradeBadge grade={item.grade} />
                </dt>
                <dd className="text-sm leading-relaxed text-[#525252] sm:col-span-9">
                  {item.criteria}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="cli" className="border-b border-[#e5e5e5] py-16 sm:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
              Built for paranoid developers
            </h2>
            <p className="mt-3 max-w-prose text-pretty text-base text-[#525252]">
              A privacy tool should never ask for blind trust. Inspect the single-file source at{" "}
              <a
                href="/unsnitch.mjs"
                className="font-mono text-sm text-[#0a0a0a] underline underline-offset-4"
              >
                /unsnitch.mjs
              </a>
              , preview every action before anything changes, then jump straight to the macOS and
              cloud settings a CLI cannot safely touch.
            </p>

            <dl className="mt-8 space-y-5">
              {GUARANTEES.map((item) => (
                <div key={item.title} className="border-t border-[#e5e5e5] pt-4">
                  <dt className="text-sm font-semibold text-[#0a0a0a]">{item.title}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-[#525252]">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <TerminalDemo />
            <CommandCopy
              command="npx -y github:gwendall/unsnitch clean --dry-run"
              label="Preview cleanup and CLI hardening"
            />
            <CommandCopy
              command="curl -fsSL https://unsnitch.ai/run.sh | sh -s -- checklist --open"
              label="Open macOS Privacy panes (without npx)"
            />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
              One folder per app. Open to field audits.
            </h2>
            <p className="mt-3 max-w-prose text-pretty text-base text-[#525252]">
              Caught an AI desktop app opening a remote tunnel, injecting MCP servers, or writing
              unencrypted logs? Add a self-contained module under src/apps/&lt;slug&gt;/ with a
              reproducible fixture test and both the standalone bundle and this site update
              automatically.
            </p>
          </div>
          <a
            href="https://github.com/gwendall/unsnitch"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#0a0a0a] px-4 py-2.5 text-sm font-medium text-[#ffffff] transition-colors hover:bg-[#262626]"
          >
            Contribute on GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
