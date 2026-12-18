import { isValidElement, type ReactElement, type ReactNode } from "react";
import InkOrbitFeatures from "@/components/ui/ink-orbit-features";

interface Copy {
  description: string;
  title: string;
}

function textOf(node: ReactNode): string {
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

export function WhatItEdits({ children }: { children?: ReactNode }) {
  const blocks = (Array.isArray(children) ? children : [children])
    .filter((node): node is ReactElement => isValidElement(node))
    .map((node) => textOf(node).replace(/\s+/g, " ").trim())
    .filter((text) => text.length > 0);

  const title = blocks[0] ?? "What it edits";
  const copies: Copy[] = [];

  for (let index = 1; index + 1 < blocks.length; index += 2) {
    copies.push({
      title: blocks[index],
      description: blocks[index + 1],
    });
  }

  const [collaboration, reports, integrations, insights] = copies;

  return (
    <div className="layout-band px-4 py-6 sm:px-8">
      <div className="sheet-frame">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <InkOrbitFeatures
          collaboration={collaboration}
          insights={insights}
          integrations={integrations}
          reports={reports}
          title={title}
        />
      </div>
    </div>
  );
}
