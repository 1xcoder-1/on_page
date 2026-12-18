"use client";

import { Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { INLINE_CODE } from "@/components/page/surface";
import { cn } from "@/lib/utils";

const FAQS: { answer: ReactNode; question: string }[] = [
  {
    question: "Does Onpage change production?",
    answer:
      "No. Onpage only works in development. The Next config, the plugin and the component do nothing in production.",
  },
  {
    question: "Does it need a separate admin?",
    answer: (
      <>
        No. Onpage edits the page you are already looking at. Press Alt+E, click
        a block, and your changes save straight to the{" "}
        <code className={INLINE_CODE}>.mdx</code> file in development.
      </>
    ),
  },
  {
    question: "What can I edit?",
    answer:
      "Headings, paragraphs, lists, quotes, tables, task lists, code, images and file settings. Custom components and imports stay as written.",
  },
  {
    question: "How are images saved?",
    answer: (
      <>
        Images are saved to <code className={INLINE_CODE}>public/uploads</code>{" "}
        with a name based on the image itself, so pasting the same image twice
        saves it once.
      </>
    ),
  },
  {
    question: "Does it work with Astro and Vite?",
    answer: (
      <>
        Yes. Astro and other Vite apps use the same local server through{" "}
        <code className={INLINE_CODE}>@onppage/onpage/astro</code> and{" "}
        <code className={INLINE_CODE}>@onppage/onpage/vite</code>.
      </>
    ),
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <h2>FAQ</h2>
      <div className="layout-band px-4 py-6 sm:px-8">
        <div className="sheet-frame">
          <span className="hero-handle hero-handle-tl" />
          <span className="hero-handle hero-handle-tr" />
          <span className="hero-handle hero-handle-bl" />
          <span className="hero-handle hero-handle-br" />
          <div className="sheet-card">
            <div className="hero-canvas">
              {FAQS.map(({ answer, question }, index) => {
                const isOpen = openIndex === index;
                const questionId = `faq-question-${index}`;
                const answerId = `faq-answer-${index}`;

                return (
                  <div
                    className="border-b border-(--sheet-border) last:border-b-0"
                    key={question}
                  >
                    <button
                      aria-controls={answerId}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/40 sm:items-center sm:gap-4 sm:px-5"
                      id={questionId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      type="button"
                    >
                      <span
                        aria-hidden="true"
                        className="w-3 shrink-0 font-mono text-tiny leading-none tracking-[0.16em] text-(--sheet-muted-foreground)"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 text-lead font-medium text-(--sheet-foreground)">
                        {question}
                      </span>
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center border border-(--sheet-border) text-(--sheet-muted-foreground) transition-transform duration-300 ease-out",
                          isOpen && "rotate-45"
                        )}
                      >
                        <Plus className="size-3.5" strokeWidth={1.8} />
                      </span>
                    </button>
                    <div
                      aria-hidden={!isOpen}
                      aria-labelledby={questionId}
                      className={cn(
                        "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      )}
                      id={answerId}
                      role="region"
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p className="max-w-2xl pr-4 pb-4 pl-10 text-sm leading-relaxed text-black/70 dark:text-white/70 sm:pr-5 sm:pb-5 sm:pl-12">
                          {answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
