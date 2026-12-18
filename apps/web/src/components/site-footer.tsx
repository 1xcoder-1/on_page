import { SquarePen } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="layout-band flex flex-col items-start gap-4 p-4 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <Link
        className="group/mark type-display inline-flex items-center gap-2 text-lg text-foreground"
        href="/"
      >
        <SquarePen className="h-5 w-auto" />
        onpage
      </Link>
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="relative flex size-8 shrink-0 rounded-full shadow-xs select-none after:absolute after:inset-0 after:rounded-full after:mix-blend-darken dark:after:mix-blend-lighten">
          <Image
            alt=""
            className="aspect-square size-full rounded-full object-cover"
            height={32}
            src="/1xcoder.png"
            width={32}
          />
        </span>
        <span>
          By{" "}
          <a
            className="font-medium text-foreground transition-colors hover:text-muted-foreground"
            href="https://x.com/1xcoder"
            rel="noreferrer"
            target="_blank"
          >
            1xcoder
          </a>
        </span>
      </div>
      <a className="text-xs" href="#main-content">
        Back to top <span aria-hidden="true">↑</span>
      </a>
    </footer>
  );
}
