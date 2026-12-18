import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#e5e5e5] bg-[#fafafa]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="font-mono text-sm font-semibold tracking-tight text-[#0a0a0a] transition-colors hover:text-[#525252]"
        >
          unsnitch.ai
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-5 sm:gap-6">
          <Link
            href="/#apps"
            className="text-sm font-medium text-[#525252] transition-colors hover:text-[#0a0a0a]"
          >
            Apps
          </Link>
          <Link
            href="/#cli"
            className="text-sm font-medium text-[#525252] transition-colors hover:text-[#0a0a0a]"
          >
            CLI
          </Link>
          <a
            href="https://github.com/gwendall/unsnitch"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-[#525252] transition-colors hover:text-[#0a0a0a]"
          >
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
