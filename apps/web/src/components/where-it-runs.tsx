import { ArrowRight, CircleOff, RadioTower, Terminal } from "lucide-react";
import type { ReactNode } from "react";
import { RichText, richTexts } from "@/components/rich-text";

export function WhereItRuns({ children }: { children?: ReactNode }) {
  const texts = richTexts(children);

  return (
    <div className="layout-band px-4 py-6 sm:px-8">
      <div className="sheet-frame">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <div className="sheet-card">
          <div className="hero-canvas grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-8">
            <div className="border border-(--sheet-border) bg-(--sheet-background) p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)">
                  development
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-foreground)">
                  <span className="size-1.5 rounded-full bg-(--sheet-foreground)" />
                  active
                </span>
              </div>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <div className="border border-(--sheet-border) bg-(--sheet-card) p-3">
                  <Terminal
                    className="size-4 text-(--sheet-foreground)"
                    strokeWidth={1.7}
                  />
                  <div className="mt-2 font-mono text-xs text-(--sheet-foreground)">
                    next dev
                  </div>
                  <div className="mt-0.5 truncate text-micro text-(--sheet-muted-foreground)">
                    @onppage/onpage/next
                  </div>
                </div>
                <ArrowRight
                  className="size-4 text-(--sheet-muted-foreground)"
                  strokeWidth={1.7}
                />
                <div className="border border-(--sheet-border) bg-(--sheet-card) p-3">
                  <RadioTower
                    className="size-4 text-(--sheet-foreground)"
                    strokeWidth={1.7}
                  />
                  <div className="mt-2 font-mono text-xs text-(--sheet-foreground)">
                    local server
                  </div>
                  <div className="mt-0.5 truncate text-micro text-(--sheet-muted-foreground)">
                    localhost
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border border-dashed border-(--sheet-border) px-3 py-2">
                <span className="inline-flex items-center gap-2 text-xs text-(--sheet-muted-foreground)">
                  <CircleOff className="size-3.5" strokeWidth={1.7} />
                  production
                </span>
                <span className="font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)">
                  off
                </span>
              </div>
            </div>
            <div className="min-w-0">
              <span
                aria-hidden="true"
                className="font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)"
              >
                runtime
              </span>
              {texts.map((text, index) => (
                <p
                  className="mt-2 text-lead leading-relaxed tracking-[-0.015em] text-black/75 dark:text-white/75"
                  key={index}
                >
                  <RichText text={text} />
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
