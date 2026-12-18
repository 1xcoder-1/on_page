"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { SMALL_ICON_BUTTON } from "./surface";

function HeadingAnchor({ id }: { id: string }) {
  return (
    <CopyButton
      className={cn(
        SMALL_ICON_BUTTON,
        "ms-1 opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      )}
      label="Copy link to this section"
      text={() => `${location.origin}${location.pathname}#${id}`}
    />
  );
}

export function Heading2({
  children,
  id,
}: {
  children: ReactNode;
  id: string;
}) {
  return (
    <div
      className="layout-band group/heading flex items-center gap-1"
      data-heading=""
      data-level="h2"
    >
      <h2
        className="type-display min-w-0 scroll-mt-24 text-lg leading-[1.4] font-medium text-foreground"
        id={id}
      >
        {children}
      </h2>
      <HeadingAnchor id={id} />
    </div>
  );
}

export function Heading3({
  children,
  id,
}: {
  children: ReactNode;
  id: string;
}) {
  return (
    <div
      className="layout-band group/heading flex items-center gap-1"
      data-heading=""
      data-level="h3"
    >
      <h3
        className="type-display min-w-0 scroll-mt-24 text-sm leading-[1.4] font-medium text-foreground"
        id={id}
      >
        {children}
      </h3>
      <HeadingAnchor id={id} />
    </div>
  );
}
