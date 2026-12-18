"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { CheckGlyph, CopyGlyph } from "./glyphs";

const layers =
  "absolute inset-0 transition-[opacity,filter,scale] duration-200 ease-in-out";

function SwapLayer({
  copied,
  glyph,
}: {
  copied: boolean;
  glyph: "copy" | "check";
}) {
  const visible = glyph === "copy" ? !copied : copied;
  const Icon = glyph === "copy" ? CopyGlyph : CheckGlyph;
  return (
    <span
      aria-hidden="true"
      className={cn(
        layers,
        !visible && "scale-25 opacity-0 blur-xs",
        glyph === "check" && "text-emerald-500"
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

export function CopyButton({
  className,
  label,
  text,
}: {
  className?: string;
  label: string;
  text: string | (() => string);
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
    <button
      aria-label={copied ? "Copied" : label}
      className={className}
      onClick={() =>
        navigator.clipboard
          .writeText(typeof text === "function" ? text() : text)
          .then(() => setCopied(true))
          .catch(() => undefined)
      }
      tabIndex={0}
      type="button"
    >
      <span aria-hidden="true" className="relative size-4">
        <SwapLayer copied={copied} glyph="copy" />
        <SwapLayer copied={copied} glyph="check" />
      </span>
    </button>
  );
}
