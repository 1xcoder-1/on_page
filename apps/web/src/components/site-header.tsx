import { SquarePen } from "lucide-react";
import Link from "next/link";
import { GithubGlyph } from "@/components/page/glyphs";
import { BADGE } from "@/components/page/surface";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const PILL_ITEM =
  "flex size-7 items-center justify-center rounded-full bg-transparent text-black/75 transition-colors duration-200 hover:bg-black/5 dark:text-white/80 dark:hover:bg-white/10";

export function SiteHeader({ version }: { version?: string }) {
  return (
    <header className="layout-band flex items-center justify-between gap-3 px-4 py-3 sm:px-8">
      <div className="flex items-center gap-2.5">
        <Link
          aria-label="Onpage home"
          className="group/mark flex items-center gap-2 text-lg font-medium tracking-[-0.01em]"
          href="/"
        >
          <SquarePen className="size-4 text-black/80 dark:text-white/85" />
          <span className="font-serif-italic">onpage</span>
        </Link>
        {version ? (
          <span className={cn(BADGE, "hidden sm:inline-flex")}>{version}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-3 sm:gap-4">
        <nav
          aria-label="Primary"
          className="flex items-center gap-3 text-xs sm:gap-4 sm:text-sm"
        >
          <Link
            className="text-black/55 transition-colors hover:text-black dark:text-white/55 dark:hover:text-white"
            href="/features"
          >
            Features
          </Link>
          <Link
            className="text-black/55 transition-colors hover:text-black dark:text-white/55 dark:hover:text-white"
            href="/llms"
          >
            LLMs
          </Link>
        </nav>
        <div className="flex h-8 items-center gap-0.5 rounded-full bg-black/5 p-0.5 dark:bg-white/10">
          <ThemeToggle className={PILL_ITEM} />
          <a
            aria-label="Onpage on GitHub"
            className={PILL_ITEM}
            href="https://github.com/1xcoder-1/on_page"
            rel="noreferrer"
            target="_blank"
          >
            <GithubGlyph className="size-3.75 shrink-0" />
          </a>
        </div>
      </div>
    </header>
  );
}
