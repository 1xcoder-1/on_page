const BUTTON =
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50";

export const ICON_BUTTON = `${BUTTON} size-8`;

export const SMALL_ICON_BUTTON = `${BUTTON} size-7 rounded-[min(var(--radius-md),12px)]`;

export const BADGE =
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl bg-secondary px-2 py-0.5 text-xs font-medium whitespace-nowrap text-secondary-foreground transition-all";

export const CARD =
  "group/card flex min-w-0 flex-col overflow-hidden bg-card text-sm text-card-foreground [--card-spacing:--spacing(4)] rounded-none";

export const ALERT =
  "group/alert relative grid w-full gap-0.5 bg-card px-2.5 py-2 text-left text-sm text-card-foreground border-0 rounded-none has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4";

export const INLINE_CODE =
  "rounded bg-muted px-1 py-0.5 font-mono text-[0.8em] text-foreground";

export const LINK =
  "underline underline-offset-3 transition-colors hover:text-foreground";

export const TABLE_HEAD =
  "h-10 px-4 text-left align-middle font-medium whitespace-nowrap text-foreground";

export const TABLE_CELL = "px-4 py-2 align-middle whitespace-nowrap";

export const TABLE_ROW = "border-b transition-colors hover:bg-muted/50";
