import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e5e5e5] bg-[#fafafa]">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-8 text-sm text-[#525252] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/" className="font-mono font-medium text-[#0a0a0a]">
            unsnitch.ai
          </Link>
          <span>Offline CLI & public audit registry</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <a
            href="https://github.com/gwendall/unsnitch"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[#0a0a0a]"
          >
            Source (MIT)
          </a>
          <a
            href="https://github.com/gwendall/unsnitch/issues/new"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[#0a0a0a]"
          >
            Report an app
          </a>
        </div>
      </div>
    </footer>
  );
}
