"use client";

import { useSyncExternalStore } from "react";
import { MoonGlyph, SunGlyph } from "@/components/page/glyphs";
import { ICON_BUTTON } from "@/components/page/surface";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const isDark = () => document.documentElement.classList.contains("dark");

export function ThemeToggle({
  className = ICON_BUTTON,
}: {
  className?: string;
}) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const toggle = () => {
    const apply = () => {
      const next = !isDark();
      document.documentElement.classList.toggle("dark", next);
      document.documentElement.style.colorScheme = next ? "dark" : "light";
      localStorage.setItem("onpage.theme", next ? "dark" : "light");
      for (const listener of listeners) {
        listener();
      }
    };
    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => void;
    };
    if (doc.startViewTransition) {
      doc.startViewTransition(apply);
    } else {
      apply();
    }
  };

  return (
    <button
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={className}
      onClick={toggle}
      tabIndex={0}
      type="button"
    >
      <SunGlyph className="hidden size-3.5 shrink-0 dark:block" />
      <MoonGlyph className="size-3.5 shrink-0 dark:hidden" />
    </button>
  );
}
