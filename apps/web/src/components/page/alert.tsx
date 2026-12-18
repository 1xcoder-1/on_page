import type { ReactNode } from "react";
import { InfoGlyph } from "./glyphs";
import { ALERT } from "./surface";

export function Alert({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="layout-band min-w-0" data-layout-surface="">
      <div className={ALERT} data-slot="alert" role="note">
        <InfoGlyph />
        <div className="font-medium">{title}</div>
        <div className="text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_p:not(:last-child)]:mb-4 [&>p:last-child]:mb-0">
          {children}
        </div>
      </div>
    </div>
  );
}
