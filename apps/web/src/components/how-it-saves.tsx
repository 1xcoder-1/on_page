import { FilePen, Image as ImageIcon, ShieldAlert, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { RichText, richTexts } from "@/components/rich-text";
import { cn } from "@/lib/utils";

const ICONS = [FilePen, ShieldAlert, Undo2, ImageIcon];
const CELL_BORDERS = [
  "border-b sm:border-r",
  "border-b",
  "border-b sm:border-b-0 sm:border-r",
  "sm:border-b-0",
];

export function HowItSaves({ children }: { children?: ReactNode }) {
  const texts = richTexts(children);

  return (
    <div className="layout-band px-4 py-6 sm:px-8">
      <div className="sheet-frame">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <div className="sheet-card">
          <div className="hero-canvas grid sm:grid-cols-2">
            {texts.map((text, index) => {
              const Icon = ICONS[index % ICONS.length];
              return (
                <div
                  className={cn(
                    "group relative flex gap-4 border-(--sheet-border) p-4 transition-colors sm:p-5",
                    CELL_BORDERS[index] ?? "border-b"
                  )}
                  key={index}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center border border-(--sheet-border) bg-(--sheet-card) text-(--sheet-foreground) transition-colors group-hover:border-(--sheet-ring)">
                    <Icon className="size-4" strokeWidth={1.7} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span
                      aria-hidden="true"
                      className="font-mono text-tiny leading-none tracking-[0.16em] text-(--sheet-muted-foreground)"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="mt-2 text-lead leading-relaxed tracking-[-0.015em] text-black/75 transition-colors group-hover:text-black dark:text-white/75 dark:group-hover:text-white">
                      <RichText text={text} />
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
