import {
  Code2,
  Keyboard,
  List,
  Redo2,
  RotateCcw,
  SquarePen,
  Undo2,
} from "lucide-react";
import type { ReactNode } from "react";

function Action({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full text-(--sheet-muted-foreground) transition-colors hover:bg-black/5 hover:text-(--sheet-foreground) sm:size-9 dark:hover:bg-white/10">
      {children}
    </span>
  );
}

export function ToolbarGraphic() {
  return (
    <div className="layout-band sheet-toolbar-band flex w-full justify-center px-4 sm:px-8">
      <div aria-hidden="true" className="sheet-frame mx-auto w-max">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <div className="sheet-card sheet-toolbar select-none">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full text-(--sheet-foreground) sm:size-9">
            <SquarePen className="size-4 sm:size-4.5" />
          </span>
          <span className="mx-0.5 h-4 w-px shrink-0 bg-(--sheet-border)" />
          <Action>
            <Undo2 className="size-4" />
          </Action>
          <Action>
            <Redo2 className="size-4" />
          </Action>
          <Action>
            <RotateCcw className="size-4" />
          </Action>
          <span className="mx-0.5 h-4 w-px shrink-0 bg-(--sheet-border)" />
          <Action>
            <List className="size-4" />
          </Action>
          <Action>
            <Code2 className="size-4" />
          </Action>
          <Action>
            <Keyboard className="size-4" />
          </Action>
          <Action>
            <span className="size-3 rounded-full bg-sky-400" />
          </Action>
        </div>
      </div>
    </div>
  );
}
