"use client";

import { Bot, Check, Copy } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function InlineText({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    index % 2 === 1 ? (
      <code className="sheet-inline-code" key={index}>
        {part}
      </code>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  );
}

export function AgentPrompt({
  intro,
  outro,
  prompt,
  steps,
}: {
  intro: string;
  outro: string;
  prompt: string;
  steps: string[];
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="layout-band px-4 py-6 sm:px-8">
      <div className="sheet-frame">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <div className="sheet-card">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex min-w-0 items-center gap-2 px-1">
              <Bot
                aria-hidden="true"
                className="size-4 shrink-0 text-(--sheet-foreground)"
                strokeWidth={1.7}
              />
              <span className="text-sm font-medium text-(--sheet-foreground)">
                Agent prompt
              </span>
              <span className="hidden text-xs text-(--sheet-muted-foreground) sm:inline">
                Claude, Codex, or any coding agent
              </span>
            </div>
            <button
              aria-label={copied ? "Copied" : "Copy prompt"}
              className="sheet-button sheet-button-solid gap-1.5 px-3 text-xs"
              onClick={() =>
                navigator.clipboard
                  .writeText(prompt)
                  .then(() => setCopied(true))
                  .catch(() => undefined)
              }
              type="button"
            >
              <span aria-hidden="true" className="relative size-3.5">
                <Copy
                  className={cn(
                    "absolute inset-0 size-3.5 transition-[opacity,scale] duration-300 ease-standard",
                    copied && "scale-25 opacity-0"
                  )}
                />
                <Check
                  className={cn(
                    "absolute inset-0 size-3.5 transition-[opacity,scale] duration-300 ease-standard",
                    !copied && "scale-25 opacity-0"
                  )}
                />
              </span>
              <span aria-hidden="true" className="grid">
                <span
                  className={cn(
                    "col-start-1 row-start-1 text-center transition-opacity duration-300 ease-standard",
                    copied ? "opacity-0" : "opacity-100"
                  )}
                >
                  Copy prompt
                </span>
                <span
                  className={cn(
                    "col-start-1 row-start-1 text-center transition-opacity duration-300 ease-standard",
                    copied ? "opacity-100" : "opacity-0"
                  )}
                >
                  Copied
                </span>
              </span>
            </button>
          </div>
          <div className="sheet-card-band px-4 py-4 sm:px-5 sm:py-5">
            <div className="max-w-none text-sm leading-relaxed text-black/75 dark:text-white/75">
              <p>
                <InlineText text={intro} />
              </p>
              <ol className="mt-4 flex flex-col gap-3">
                {steps.map((step, index) => (
                  <li className="flex gap-3" key={step}>
                    <span
                      aria-hidden="true"
                      className="mt-px flex size-6 shrink-0 items-center justify-center border border-(--sheet-border) bg-(--sheet-card) font-mono text-tiny tracking-[0.08em] text-(--sheet-muted-foreground)"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <InlineText text={step} />
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-(--sheet-muted-foreground)">
                <InlineText text={outro} />
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
