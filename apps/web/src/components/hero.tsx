"use client";

import { Kbd } from "@/components/kbd";

export function Hero() {
  const triggerEdit = () => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        altKey: true,
        bubbles: true,
        code: "KeyE",
        key: "e",
      })
    );
  };

  return (
    <div className="layout-band hero-canvas px-4 py-10 text-center sm:px-8 sm:py-14">
      <h1 className="sheet-hero mx-auto">
        Edit your{" "}
        <span className="hero-frame">
          <span className="hero-handle hero-handle-tl" />
          <span className="hero-handle hero-handle-tr" />
          <span className="hero-handle hero-handle-bl" />
          <span className="hero-handle hero-handle-br" />
          MDX
        </span>{" "}
        on the page.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed tracking-[-0.015em] text-black/65 dark:text-white/65 sm:text-base">
        An inline MDX editor for Next.js. Press{" "}
        <button
          className="interactive pressable inline-flex cursor-pointer items-baseline gap-1 rounded align-baseline"
          onClick={triggerEdit}
          title="Toggle edit mode"
          type="button"
        >
          <Kbd>Alt</Kbd>
          <span aria-hidden="true" className="text-xs opacity-50">
            +
          </span>
          <Kbd>E</Kbd>
        </button>
        , click any block on the page, and your changes save straight to the{" "}
        <span className="font-mono text-[0.9em] font-medium text-black dark:text-white">
          .mdx
        </span>{" "}
        file in dev.
      </p>
    </div>
  );
}
