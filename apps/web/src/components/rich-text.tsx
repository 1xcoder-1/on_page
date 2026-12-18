import {
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { INLINE_CODE } from "@/components/page/surface";

function markedText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(markedText).join("");
  }
  if (isValidElement<{ children?: ReactNode; className?: string }>(node)) {
    const inner = markedText(node.props.children);
    const isCode =
      node.type === "code" ||
      (typeof node.type === "function" && node.type.name === "Code") ||
      node.props.className?.includes("font-mono");
    return isCode ? `\u0000${inner}\u0000` : inner;
  }
  return "";
}

export function richTexts(children: ReactNode): string[] {
  return (Array.isArray(children) ? children : [children])
    .filter((node): node is ReactElement => isValidElement(node))
    .map((node) => markedText(node).replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

export function RichText({ text }: { text: string }) {
  return text.split("\u0000").map((part, index) =>
    index % 2 === 1 ? (
      <code className={INLINE_CODE} key={index}>
        {part}
      </code>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  );
}
