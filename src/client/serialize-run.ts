import type { JSONContent } from "@tiptap/core";
import type { Mark, Node as PMNode } from "@tiptap/pm/model";
import type {
  AlignType,
  BlockContent,
  DefinitionContent,
  ListItem,
  Table as MdastTable,
  PhrasingContent,
  RootContent,
  TableCell,
} from "mdast";
import {
  LINE_BREAK,
  type MarkdownStyle,
  type RawNode,
  straighten,
  stringifyBlock,
} from "../shared/markdown";
import type { ListAttrs } from "./lists";

export interface Original {
  fingerprint: string;
  gapBefore: string;
  previousId: string | null;
  source: string;
}

export function fingerprint(node: PMNode): string {
  const json = node.toJSON() as JSONContent;
  const { id: _id, ...attrs } = json.attrs ?? {};
  return JSON.stringify({ ...json, attrs });
}

export function serializeBlock(node: PMNode, style: MarkdownStyle): string {
  return stringifyBlock(blockToMdast(node, style), style, listMarkers(node));
}

function listMarkers(node: PMNode) {
  if (node.type.name !== "list") {
    return undefined;
  }
  const attrs = node.attrs as ListAttrs;
  return attrs.ordered
    ? { bulletOrdered: attrs.marker, incrementListMarker: attrs.increment }
    : { bullet: attrs.marker };
}

function markerKey(node: PMNode): string {
  if (node.type.name !== "list") {
    return "";
  }
  const attrs = node.attrs as ListAttrs;
  return attrs.ordered
    ? `1${attrs.marker}${attrs.increment ? "+" : ""}`
    : `0${attrs.marker}`;
}

function listChild(node: PMNode, parent: PMNode, style: MarkdownStyle) {
  return node.type.name === "list" && markerKey(node) !== markerKey(parent)
    ? ({ type: "raw", value: serializeBlock(node, style) } as RawNode)
    : blockToMdast(node, style);
}

export function blockToMdast(node: PMNode, style: MarkdownStyle): RootContent {
  switch (node.type.name) {
    case "paragraph":
      return {
        children: inlineToMdast(node, style),
        type: "paragraph",
      };
    case "heading":
      return {
        children: inlineToMdast(node, style),
        depth: node.attrs.level,
        type: "heading",
      };
    case "codeBlock":
      return {
        lang: node.attrs.language || null,
        meta: node.attrs.meta || null,
        type: "code",
        value: node.textContent,
      };
    case "list":
      return listToMdast(node, style);
    case "horizontalRule":
      return { type: "thematicBreak" };
    case "blockquote":
      return {
        children: node.children.map((child) =>
          blockToMdast(child, style)
        ) as Array<BlockContent | DefinitionContent>,
        type: "blockquote",
      };
    case "table":
      return tableToMdast(node, style);
    case "spacer":
      return { type: "raw", value: node.attrs.raw || LINE_BREAK };
    case "footnote":
      return {
        children: node.children.map((child) =>
          blockToMdast(child, style)
        ) as Array<BlockContent | DefinitionContent>,
        identifier: String(node.attrs.identifier ?? ""),
        label: node.attrs.label ? String(node.attrs.label) : null,
        type: "footnoteDefinition",
      };
    case "math":
      return {
        meta: node.attrs.meta ? String(node.attrs.meta) : null,
        type: "math",
        value: node.textContent,
      } as unknown as RootContent;
    case "htmlBlock":
      return {
        type: "html",
        value: node.textContent,
      };
    case "definitionList":
      return {
        children: node.children.map((child) =>
          child.type.name === "definitionTerm"
            ? {
                children: inlineToMdast(child, style),
                type: "defListTerm",
              }
            : {
                children: child.children.map((block) =>
                  blockToMdast(block, style)
                ),
                type: "defListDescription",
              }
        ),
        type: "defList",
      } as unknown as RootContent;
    case "jsxContainer": {
      const open = String(node.attrs.open ?? "");
      const close = String(node.attrs.close ?? "");
      const indent = /\n([ \t]+)$/.exec(open)?.[1] ?? "";
      const inner = node.children
        .map((child) => stringifyBlock(blockToMdast(child, style), style))
        .join("\n\n");
      const indented = indent
        ? inner.replace(/\n([^\n])/g, `\n${indent}$1`)
        : inner;
      return {
        type: "raw",
        value: `${open}${indented}${close}`,
      };
    }
    default:
      return { type: "raw", value: node.attrs.raw };
  }
}

function listToMdast(list: PMNode, style: MarkdownStyle): RootContent {
  const attrs = list.attrs as ListAttrs;
  const children: ListItem[] = [];
  list.forEach((item) => {
    if (item.content.size === 0) {
      return;
    }
    const blocks = [...item.children].map((child) =>
      listChild(child, list, style)
    );
    if (blocks.every(isEmptyParagraph)) {
      return;
    }
    children.push({
      checked: item.attrs.checked ?? null,
      children: blocks as Array<BlockContent | DefinitionContent>,
      gap: item.attrs.gap,
      spread: item.attrs.spread,
      type: "listItem",
    });
  });
  return {
    children,
    ordered: attrs.ordered,
    spread: attrs.spread,
    start: attrs.ordered ? attrs.start : null,
    type: "list",
  };
}

function isEmptyParagraph(node: RootContent): boolean {
  return node.type === "paragraph" && node.children.length === 0;
}

function tableToMdast(table: PMNode, style: MarkdownStyle): RootContent {
  const rows: RootContent[] = [];
  const align: AlignType[] = [];
  table.forEach((row) => {
    const cells: TableCell[] = [];
    row.forEach((cell, _offset, column) => {
      if (!align[column]) {
        align[column] = (cell.attrs.align as AlignType) ?? null;
      }
      cells.push({
        children: cellToInline(cell, style),
        type: "tableCell",
      });
    });
    rows.push({ children: cells, type: "tableRow" });
  });
  return {
    align: align.some(Boolean) ? align : null,
    children: rows as MdastTable["children"],
    type: "table",
  };
}

function cellToInline(cell: PMNode, style: MarkdownStyle): PhrasingContent[] {
  const children: PhrasingContent[] = [];
  cell.forEach((child) => {
    if (child.type.name !== "paragraph") {
      return;
    }
    const inline = inlineToMdast(child, style);
    if (inline.length === 0) {
      return;
    }
    if (children.length > 0) {
      children.push({ type: "break" });
    }
    children.push(...inline);
  });
  return children;
}

function hasInline(node: PMNode): boolean {
  let found = false;
  node.descendants((child) => {
    found ||= child.isInline && child.type.name !== "imageUpload";
    return !found;
  });
  return found;
}

const MARK_ORDER = ["link", "jsx", "bold", "italic", "strike"];

function inlineToMdast(block: PMNode, style: MarkdownStyle): PhrasingContent[] {
  const root: PhrasingContent[] = [];
  const stack: { mark: Mark; children: PhrasingContent[] }[] = [];

  block.forEach((child) => {
    const marks = child.marks
      .filter((mark) => mark.type.name !== "code")
      .sort(
        (a, b) =>
          MARK_ORDER.indexOf(a.type.name) - MARK_ORDER.indexOf(b.type.name)
      );

    let keep = 0;
    while (
      keep < stack.length &&
      keep < marks.length &&
      stack[keep]?.mark.eq(marks[keep] as Mark)
    ) {
      keep++;
    }
    stack.length = keep;

    for (const mark of marks.slice(keep)) {
      const container = markToMdast(mark);
      (stack.at(-1)?.children ?? root).push(container);
      stack.push({
        children: (container as { children: PhrasingContent[] }).children,
        mark,
      });
    }

    const parent = stack.at(-1)?.children ?? root;
    const leaf = inlineLeafToMdast(child, style);
    if (leaf) {
      parent.push(leaf);
    }
  });

  const children = hoistWhitespace(root);
  trimEdges(children);
  return children.filter(
    (child) => child.type !== "text" || child.value !== ""
  );
}

function inlineLeafToMdast(
  child: PMNode,
  style: MarkdownStyle
): PhrasingContent | null {
  if (child.isText) {
    const isCode = child.marks.some((mark) => mark.type.name === "code");
    return isCode
      ? { type: "inlineCode", value: child.text ?? "" }
      : {
          type: "text",
          value: straighten(child.text ?? "", style.smartypants),
        };
  }
  switch (child.type.name) {
    case "image":
      return {
        alt: child.attrs.alt || null,
        title: child.attrs.title || null,
        type: "image",
        url: child.attrs.src ?? "",
      };
    case "footnoteReference":
      return {
        identifier: String(child.attrs.identifier ?? ""),
        label: child.attrs.label ? String(child.attrs.label) : null,
        type: "footnoteReference",
      };
    case "inlineMath":
      return {
        type: "inlineMath",
        value: String(child.attrs.value ?? ""),
      } as unknown as PhrasingContent;
    case "imageUpload":
      return null;
    default:
      return { type: "raw", value: child.attrs.raw ?? "" };
  }
}

function trimEdges(children: PhrasingContent[]): {
  lead: string;
  trail: string;
} {
  const first = children[0];
  const last = children.at(-1);
  let lead = "";
  let trail = "";
  if (first?.type === "text") {
    lead = /^\s+/.exec(first.value)?.[0] ?? "";
    first.value = first.value.slice(lead.length);
  }
  if (last?.type === "text") {
    trail = /\s+$/.exec(last.value)?.[0] ?? "";
    last.value = last.value.slice(0, last.value.length - trail.length);
  }
  return { lead, trail };
}

const TRIMMED = new Set(["strong", "emphasis", "delete"]);

function hoistWhitespace(nodes: PhrasingContent[]): PhrasingContent[] {
  return nodes.flatMap((node): PhrasingContent[] => {
    if (!("children" in node)) {
      return [node];
    }
    const children = hoistWhitespace(node.children as PhrasingContent[]);
    const parent = node as { children: PhrasingContent[] };
    parent.children = children;
    if (!TRIMMED.has(node.type)) {
      return [node];
    }

    const { lead, trail } = trimEdges(children);
    const kept = children.filter(
      (child) => child.type !== "text" || child.value !== ""
    );
    parent.children = kept;

    return [
      ...(lead ? [{ type: "text" as const, value: lead }] : []),
      ...(kept.length ? [node] : []),
      ...(trail ? [{ type: "text" as const, value: trail }] : []),
    ];
  });
}

function markToMdast(mark: Mark): PhrasingContent {
  switch (mark.type.name) {
    case "bold":
      return { children: [], type: "strong" };
    case "italic":
      return { children: [], type: "emphasis" };
    case "strike":
      return { children: [], type: "delete" };
    case "link":
      return {
        children: [],
        title: mark.attrs.title || null,
        type: "link",
        url: mark.attrs.href,
      };
    default:
      return {
        children: [],
        close: mark.attrs.close,
        open: mark.attrs.open,
        type: "jsxWrap",
      };
  }
}

export function writtenBlocks(doc: PMNode): { node: PMNode; offset: number }[] {
  const children: { node: PMNode; offset: number }[] = [];
  doc.forEach((node, offset) => children.push({ node, offset }));
  const isParagraph = (entry: { node: PMNode } | undefined) =>
    entry?.node.type.name === "paragraph" && entry.node.content.size > 0;

  return children.filter(({ node }, index) => {
    if (!(node.isAtom || hasInline(node))) {
      return false;
    }
    if (node.type.name !== "spacer" || node.attrs.id || !node.attrs.auto) {
      return true;
    }
    if (children[index - 1]?.node.type.name === "spacer") {
      return false;
    }
    let next = index + 1;
    while (children[next]?.node.type.name === "spacer") {
      next++;
    }
    return isParagraph(children[index - 1]) && isParagraph(children[next]);
  });
}

export function serializeRun(
  doc: PMNode,
  originals: Map<string, Original>,
  style: MarkdownStyle
): string {
  const parts: string[] = [];
  const used = new Set<string>();
  let previousId: string | null = null;

  for (const { node } of writtenBlocks(doc)) {
    const id: string | null = node.attrs.id ?? null;
    const original = id && !used.has(id) ? originals.get(id) : undefined;
    if (id) {
      used.add(id);
    }

    const text =
      original && original.fingerprint === fingerprint(node)
        ? original.source
        : serializeBlock(node, style);
    let gap = "\n\n";
    if (parts.length === 0) {
      gap = "";
    } else if (original && original.previousId === previousId) {
      gap = original.gapBefore;
    }
    parts.push(gap + text);
    previousId = id;
  }

  return parts.join("");
}
