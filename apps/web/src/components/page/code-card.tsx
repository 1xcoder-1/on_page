import { isValidElement, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { CARD, ICON_BUTTON } from "./surface";

export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return "";
}

export function CodeCard({
  children,
  text,
}: {
  children: ReactNode;
  text: string;
}) {
  return (
    <div className="layout-band min-w-0" data-layout-surface="">
      <div className={cn(CARD, "relative gap-0 py-0")}>
        <CopyButton
          className={cn(ICON_BUTTON, "absolute top-2 right-2 z-10")}
          label="Copy code"
          text={text}
        />
        <div className="px-(--card-spacing) py-(--card-spacing)">
          {children}
        </div>
      </div>
    </div>
  );
}
