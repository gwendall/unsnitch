import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GradeBadge, SeverityBadge, StatusBadge } from "@/components/badges";
import { CaseStudySection } from "@/components/case-study";
import { CommandCopy } from "@/components/command-copy";
import { APP_CATEGORY_LABELS, APPS, getApp } from "@/data/catalog";

interface PageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export function generateStaticParams() {
  return APPS.map((app) => ({ slug: app.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const app = getApp(slug);
  if (!app) {
    return { title: "App not found" };
  }
  return {
    title: `${app.name} (${app.vendor})`,
    description: app.tagline,
  };
}

export default async function AppDossierPage({ params }: PageProps) {
  const { slug } = await params;
  const app = getApp(slug);
  if (!app) notFound();

  const macSteps = app.manualSteps.filter((step) => step.category === "macos");
  const cloudSteps = app.manualSteps.filter((step) => step.category === "cloud");

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/#apps"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525252] transition-colors hover:text-[#0a0a0a]"
      >
        <span>&larr;</span>
        <span>All applications</span>
      </Link>

      <header className="mt-6 border-b border-[#e5e5e5] pb-10">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={app.status} verdict={app.verdict} grade={app.grade} />
          {app.hardenedGrade ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#525252]">
              <span>After clean:</span>
              <GradeBadge grade={app.hardenedGrade} showLabel={false} />
            </span>
          ) : null}
          <span className="font-mono text-sm text-[#525252]">{APP_CATEGORY_LABELS[app.category]}</span>
          <span className="text-sm text-[#a3a3a3]">/</span>
          <span className="font-mono text-sm text-[#525252]">{app.vendor}</span>
          <span className="text-sm text-[#a3a3a3]">/</span>
          <span className="font-mono text-sm text-[#525252]">{app.platforms.join(", ")}</span>
          {app.verifiedDate ? (
            <>
              <span className="text-sm text-[#a3a3a3]">/</span>
              <span className="font-mono text-sm text-[#525252]">
                Verified {app.verifiedDate}
              </span>
            </>
          ) : null}
        </div>

        <h1 className="mt-4 text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a] sm:text-4xl">
          {app.name}
        </h1>
        <p className="mt-4 max-w-prose text-pretty text-base leading-relaxed text-[#525252]">
          {app.summary}
        </p>

        {app.status === "audited" ? (
          <div className="mt-8 max-w-2xl space-y-3">
            <CommandCopy command={app.cliScanCommand} label="1. Read-only audit" />
            {app.cliCleanCommand ? (
              <CommandCopy command={app.cliCleanCommand} label="2. Clean local bridges and hooks" />
            ) : null}
          </div>
        ) : null}
      </header>

      {app.status === "audited" ? (
        <>
          <section className="border-b border-[#e5e5e5] py-12 sm:py-16">
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
              {app.verdict === "clean"
                ? `Verified security posture & opt-in checks (${app.surfaces.length})`
                : `Verified exposure surfaces (${app.surfaces.length})`}
            </h2>
            <p className="mt-2 max-w-prose text-pretty text-base text-[#525252]">
              {app.verdict === "clean"
                ? "Audited directly on a live macOS host. Default installation ships clean with no telemetry SDKs or hidden bridges; unsnitch still checks the opt-in remote and sharing surfaces below."
                : "Every process, config injection, and file path below was observed directly on a live macOS host and is covered by automated regression tests."}
            </p>

            <div className="mt-8 overflow-hidden rounded-lg border border-[#e5e5e5] bg-[#ffffff]">
              <ul className="divide-y divide-[#e5e5e5]">
                {app.surfaces.map((surface) => (
                  <li key={surface.id} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <SeverityBadge severity={surface.severity} />
                      <h3 className="text-base font-semibold text-[#0a0a0a]">{surface.title}</h3>
                    </div>
                    <p className="mt-3 max-w-prose text-pretty text-sm leading-relaxed text-[#525252]">
                      {surface.summary}
                    </p>

                    <div className="mt-4 rounded-md bg-[#111111] px-4 py-3">
                      <ul className="code-scroll space-y-1.5 overflow-x-auto font-mono text-xs text-[#e5e5e5]">
                        {surface.artifacts.map((artifact) => (
                          <li key={artifact} className="whitespace-nowrap">
                            {artifact}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-3 text-sm text-[#0a0a0a]">
                      <span className="font-semibold">Cleanup: </span>
                      <span className="text-[#525252]">{surface.cleanup}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {app.caseStudy ? <CaseStudySection study={app.caseStudy} /> : null}

          <section className="py-12 sm:py-16">
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
              Manual lockdown checklist
            </h2>
            <p className="mt-2 max-w-prose text-pretty text-base text-[#525252]">
              macOS privacy permissions and cloud account memories cannot be safely revoked by an
              offline CLI. Complete these steps after running unsnitch clean.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2">
              <div>
                <h3 className="text-base font-semibold text-[#0a0a0a]">
                  1. macOS Privacy &amp; Security
                </h3>
                <ol className="mt-4 divide-y divide-[#e5e5e5] border-t border-[#e5e5e5]">
                  {macSteps.map((step) => (
                    <li key={step.title} className="py-4">
                      <div className="text-sm font-medium text-[#0a0a0a]">{step.title}</div>
                      <p className="mt-1 text-sm leading-relaxed text-[#525252]">
                        {step.detail}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="text-base font-semibold text-[#0a0a0a]">
                  2. Cloud account &amp; connectors
                </h3>
                <ol className="mt-4 divide-y divide-[#e5e5e5] border-t border-[#e5e5e5]">
                  {cloudSteps.map((step) => (
                    <li key={step.title} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#0a0a0a]">{step.title}</span>
                        {step.url && step.url.startsWith("https://") ? (
                          <a
                            href={step.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-xs text-[#0a0a0a] underline underline-offset-4 transition-colors hover:text-[#525252]"
                          >
                            Open settings
                          </a>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#525252]">
                        {step.detail}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="py-12 sm:py-16">
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
            Planned field audit scope
          </h2>
          <p className="mt-2 max-w-prose text-pretty text-base text-[#525252]">
            We only publish rules after verifying exact files, processes, and cloud behaviors on a
            live machine. No unverified claims are shipped.
          </p>

          {app.plannedChecks && app.plannedChecks.length > 0 ? (
            <ul className="mt-6 divide-y divide-[#e5e5e5] rounded-lg border border-[#e5e5e5] bg-[#ffffff]">
              {app.plannedChecks.map((check) => (
                <li key={check} className="px-5 py-4 text-sm text-[#0a0a0a]">
                  {check}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-8">
            <a
              href={`https://github.com/gwendall/unsnitch/issues/new?title=Audit%20module:%20${encodeURIComponent(app.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-md bg-[#0a0a0a] px-4 py-2.5 text-sm font-medium text-[#ffffff] transition-colors hover:bg-[#262626]"
            >
              Submit field evidence for {app.name}
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
