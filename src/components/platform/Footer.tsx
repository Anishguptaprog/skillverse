import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/60 py-10 text-sm text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-semibold text-slate-200">{siteConfig.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            Practical systems and engineering simulations. Free to play, no mandatory signup.
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <Link href="/games" className="transition hover:text-slate-200">
            Games
          </Link>
          <Link href="/learn" className="transition hover:text-slate-200">
            Guides
          </Link>
          <Link href="/about" className="transition hover:text-slate-200">
            About
          </Link>
          <Link href="/privacy" className="transition hover:text-slate-200">
            Privacy
          </Link>
          <Link href="/terms" className="transition hover:text-slate-200">
            Terms
          </Link>
          <Link href="/contact" className="transition hover:text-slate-200">
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
