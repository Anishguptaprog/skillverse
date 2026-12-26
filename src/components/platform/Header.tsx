import Link from "next/link";
import { Terminal } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Terminal className="h-4 w-4" />
          </span>
          <span>{siteConfig.name}</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm text-slate-300 sm:gap-6">
          <Link href="/games" className="transition hover:text-white">
            Games
          </Link>
          <Link href="/learn" className="transition hover:text-white">
            Learn
          </Link>
          <Link href="/about" className="hidden transition hover:text-white sm:inline">
            About
          </Link>
          <Link
            href="/play/production-down"
            className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 sm:text-sm"
          >
            Play Now
          </Link>
        </nav>
      </div>
    </header>
  );
}
