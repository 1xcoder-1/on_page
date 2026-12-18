"use client";

import { CircleCheck, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  md: { button: "size-8", icon: "size-4" },
  sm: { button: "size-7", icon: "size-3.5" },
};

export function CopyButton({
  className,
  duration = 1000,
  label,
  size,
  text,
}: {
  className?: string;
  duration?: number;
  label: string;
  size: keyof typeof sizes;
  text: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), duration);
    return () => clearTimeout(timer);
  }, [copied, duration]);

  return (
    <button
      aria-label={copied ? "Copied" : label}
      className={cn(
        "sheet-icon-button group grid shrink-0 place-items-center",
        sizes[size].button,
        className
      )}
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(() => setCopied(true))
          .catch(() => undefined)
      }
      type="button"
    >
      <span aria-hidden="true" className={cn("relative", sizes[size].icon)}>
        <Copy
          className={cn(
            "absolute inset-0 transition-[opacity,scale,color] duration-300 ease-standard",
            sizes[size].icon,
            copied && "scale-25 opacity-0"
          )}
        />
        <CircleCheck
          className={cn(
            "absolute inset-0 transition-[opacity,scale,color] duration-300 ease-standard",
            sizes[size].icon,
            !copied && "scale-25 opacity-0"
          )}
        />
      </span>
    </button>
  );
}
