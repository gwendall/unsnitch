import type { AppCaseStudy } from "@/data/catalog";

interface CaseStudySectionProps {
  readonly study: AppCaseStudy;
}

export function CaseStudySection({ study }: CaseStudySectionProps) {
  return (
    <section id="case-study" className="border-b border-[#e5e5e5] py-12 sm:py-16">
      <h2 className="text-balance text-2xl font-semibold tracking-tight text-[#0a0a0a]">
        {study.title}
      </h2>
      <p className="mt-2 max-w-prose text-pretty text-base text-[#525252]">{study.context}</p>

      <ol className="mt-8 divide-y divide-[#e5e5e5] rounded-lg border border-[#e5e5e5] bg-[#ffffff]">
        {study.steps.map((step) => (
          <li
            key={step.stage}
            className="grid grid-cols-1 gap-2 p-5 sm:p-6 md:grid-cols-12 md:gap-6"
          >
            <div className="font-mono text-xs font-medium uppercase tracking-wide text-[#525252] md:col-span-3 md:pt-1">
              {step.stage}
            </div>
            <div className="md:col-span-9">
              <h3 className="text-base font-semibold text-[#0a0a0a]">{step.title}</h3>
              <p className="mt-2 max-w-prose text-pretty text-sm leading-relaxed text-[#525252]">
                {step.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 overflow-hidden rounded-lg border border-[#262626] bg-[#111111]">
        <div className="border-b border-[#262626] px-4 py-2.5 font-mono text-xs text-[#a3a3a3]">
          {study.configDiffTitle}
        </div>
        <pre className="code-scroll overflow-x-auto p-4 font-mono text-xs leading-6">
          <code>
            {study.configDiffLines.map((line, index) => {
              const colorClass = line.startsWith("- ")
                ? "text-[#f87171]"
                : line.startsWith("+ ")
                  ? "text-[#4ade80]"
                  : "text-[#d4d4d4]";
              return (
                <div key={`${index}-${line}`} className={`${colorClass} whitespace-pre`}>
                  {line}
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </section>
  );
}
