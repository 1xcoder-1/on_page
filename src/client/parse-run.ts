import type { JSONContent } from "@tiptap/core";
import type { Node as PMNode, Schema } from "@tiptap/pm/model";
import type {
  Table as MdastTable,
  PhrasingContent,
  RootContent,
  Text,
} from "mdast";
import type { MdxJsxTextElement } from "mdast-util-mdx-jsx";
import {
  blockType,
  curl,
  type FlatList,
  parseMdx,
  type Smartypants,
} from "../shared/markdown";
import type { BulletMarker, ListAttrs, OrderedMarker } from "./lists";
import { fingerprint, type Original } from "./serialize-run";

export interface ParsedRun {
  doc: PMNode;
  originals: Map<string, Original>;
}

export function parseRun(
  slice: string,
  schema: Schema,
  smartypants: Smartypants = false
): ParsedRun {
  const tree = curl(parseMdx(slice), smartypants);
  const originals = new Map<string, Original>();
  const content: JSONContent[] = [];
  let previous: { id: string; end: number } | null = null;

  for (const [index, node] of tree.children.entries()) {
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? slice.length;
    const id = `b${index}`;
    const json = blockToJson(node, slice);
    content.push({ ...json, attrs: { ...json.attrs, id } });
    originals.set(id, {
      fingerprint: "",
      gapBefore: previous ? slice.slice(previous.end, start) : "",
      previousId: previous?.id ?? null,
      source: slice.slice(start, end),
    });
    previous = { end, id };
  }

  if (content.length === 0) {
    content.push({ type: "paragraph" });
  }
  const doc = schema.nodeFromJSON({ content, type: "doc" });
  doc.forEach((node) => {
    const original = originals.get(node.attrs.id);
    if (original) {
      original.fingerprint = fingerprint(node);
    }
  });
  return { doc, originals };
}

function blockToJson(node: RootContent, source: string): JSONContent {
  const raw = () => sliceOf(node, source);
  switch (blockType(node)) {
    case "paragraph":
    case "media":
      return {
        content: inlineToJson(
          (node as { children: PhrasingContent[] }).children,
          source,
          []
        ),
        type: "paragraph",
      };
    case "heading":
      return {
        attrs: { level: (node as { depth: number }).depth },
        content: inlineToJson(
          (node as { children: PhrasingContent[] }).children,
          source,
          []
        ),
        type: "heading",
      };
    case "code": {
      const code = node as {
        lang?: string | null;
        meta?: string | null;
        value: string;
      };
      return {
        attrs: { language: code.lang ?? null, meta: code.meta ?? null },
        content: code.value ? [{ text: code.value, type: "text" }] : undefined,
        type: "codeBlock",
      };
    }
    case "list":
      return listToJson(node as FlatList, source);
    case "blockquote": {
      const content = (node as { children: RootContent[] }).children.map(
        (child) => blockToJson(child, source)
      );
      return {
        content: content.length ? content : [{ type: "paragraph" }],
        type: "blockquote",
      };
    }
    case "table":
      return tableToJson(node as MdastTable, source);
    case "spacer":
      return { attrs: { raw: raw() }, type: "spacer" };
    case "divider":
      return { type: "horizontalRule" };
    case "footnote": {
      const def = node as {
        children: RootContent[];
        identifier: string;
        label?: string | null;
      };
      const content = def.children.map((child) => blockToJson(child, source));
      return {
        attrs: { identifier: def.identifier, label: def.label ?? "" },
        content: content.length ? content : [{ type: "paragraph" }],
        type: "footnote",
      };
    }
    case "math": {
      const math = node as { meta?: string | null; value: string };
      return {
        attrs: { meta: math.meta ?? null },
        content: math.value ? [{ text: math.value, type: "text" }] : undefined,
        type: "math",
      };
    }
    case "html": {
      const html = node as { value: string };
      return {
        content: html.value ? [{ text: html.value, type: "text" }] : undefined,
        type: "htmlBlock",
      };
    }
    case "definitionList":
      return definitionListToJson(node, source);
    case "jsxContainer":
      return jsxContainerToJson(node, source, raw);
    default:
      return { attrs: { raw: raw() }, type: "jsxBlock" };
  }
}

function definitionListToJson(node: RootContent, source: string): JSONContent {
  const defList = node as unknown as {
    children: Array<{
      children: PhrasingContent[] | RootContent[];
      type: string;
    }>;
  };
  return {
    content: defList.children.map((child) =>
      child.type === "defListTerm"
        ? {
            content: inlineToJson(
              child.children as PhrasingContent[],
              source,
              []
            ),
            type: "definitionTerm",
          }
        : {
            content: (child.children as RootContent[]).map((c) =>
              blockToJson(c, source)
            ),
            type: "definitionDescription",
          }
    ),
    type: "definitionList",
  };
}

function jsxContainerToJson(
  node: RootContent,
  source: string,
  raw: () => string
): JSONContent {
  const element = node as { children: RootContent[] };
  const first = element.children[0]?.position?.start.offset;
  const last = element.children.at(-1)?.position?.end.offset;
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (
    first === undefined ||
    last === undefined ||
    start === undefined ||
    end === undefined
  ) {
    return { attrs: { raw: raw() }, type: "jsxBlock" };
  }
  const content = element.children.map((child) => blockToJson(child, source));
  return {
    attrs: {
      close: source.slice(last, end),
      open: source.slice(start, first),
    },
    content: content.length ? content : [{ type: "paragraph" }],
    type: "jsxContainer",
  };
}

function tableToJson(table: MdastTable, source: string): JSONContent {
  const align = table.align ?? [];
  return {
    content: table.children.map((row, rowIndex) => ({
      content: row.children.map((cell, columnIndex) => ({
        attrs: { align: align[columnIndex] ?? null },
        content: [
          {
            content: inlineToJson(cell.children, source, []),
            type: "paragraph",
          },
        ],
        type: rowIndex === 0 ? "tableHeader" : "tableCell",
      })),
      type: "tableRow",
    })),
    type: "table",
  };
}

const BLANK_LINE = /\n[ \t]*\n/;

function gapBetween(
  before: { position?: { end: { offset?: number } } } | undefined,
  after: { position?: { start: { offset?: number } } } | undefined,
  source: string
) {
  const end = before?.position?.end.offset ?? 0;
  const start = after?.position?.start.offset ?? end;
  return BLANK_LINE.test(source.slice(end, start));
}

function listToJson(list: FlatList, source: string): JSONContent {
  return {
    attrs: listAttrs(list, source),
    content: list.children.map((item, index) => ({
      attrs: {
        checked: item.checked ?? null,
        gap: index > 0 && gapBetween(list.children[index - 1], item, source),
        spread: gapBetween(item.children[0], item.children[1], source),
      },
      content: item.children.map((child) =>
        child.type === "paragraph"
          ? {
              content: inlineToJson(child.children, source, []),
              type: "paragraph",
            }
          : blockToJson(child, source)
      ),
      type: "listItem",
    })),
    type: "list",
  };
}

const ORDERED_NUMBER = /^\d+/;

function listAttrs(list: FlatList, source: string): ListAttrs {
  const [first, second] = list.children.map((item) => sliceOf(item, source));
  const spread = Boolean(list.spread);
  if (!list.ordered) {
    return { marker: first.charAt(0) as BulletMarker, ordered: false, spread };
  }
  const number = (marker: string) => ORDERED_NUMBER.exec(marker)?.[0];
  return {
    increment: second === undefined || number(second) !== number(first),
    marker: first.replace(ORDERED_NUMBER, "").charAt(0) as OrderedMarker,
    ordered: true,
    spread,
    start: list.start ?? 1,
  };
}

type JsonMark = NonNullable<JSONContent["marks"]>[number];

function textWithReferences(
  node: Text,
  source: string,
  marks: JsonMark[],
  out: JSONContent[]
) {
  const push = (value: string) => {
    if (value) {
      out.push({
        marks: marks.length ? marks : undefined,
        text: value,
        type: "text",
      });
    }
  };
  const raw = sliceOf(node, source);
  const references = [...node.value.matchAll(/\[\^[^\]\s]+\]/g)].filter(
    (match) => raw.includes(match[0])
  );
  if (references.length === 0) {
    push(node.value);
    return;
  }
  let at = 0;
  for (const reference of references) {
    const index = reference.index ?? 0;
    push(node.value.slice(at, index));
    out.push({
      attrs: { raw: reference[0] },
      marks: marks.length ? marks : undefined,
      type: "jsxInline",
    });
    at = index + reference[0].length;
  }
  push(node.value.slice(at));
}

function inlineToJson(
  nodes: PhrasingContent[],
  source: string,
  marks: JsonMark[]
): JSONContent[] {
  const out: JSONContent[] = [];
  const text = (value: string, extra: JsonMark[] = []) => {
    if (value) {
      out.push({
        marks: marks.concat(extra).length ? marks.concat(extra) : undefined,
        text: value,
        type: "text",
      });
    }
  };

  for (const node of nodes) {
    switch (node.type) {
      case "text":
        textWithReferences(node, source, marks, out);
        break;
      case "inlineCode":
        text(node.value, [{ type: "code" }]);
        break;
      case "inlineMath" as string: {
        const math = node as unknown as { value: string };
        out.push({
          attrs: { value: math.value },
          type: "inlineMath",
        });
        break;
      }
      case "image":
        out.push({
          attrs: {
            alt: node.alt ?? "",
            src: node.url,
            title: node.title ?? "",
          },
          marks: marks.length ? marks : undefined,
          type: "image",
        });
        break;
      case "strong":
        out.push(
          ...inlineToJson(node.children, source, [...marks, { type: "bold" }])
        );
        break;
      case "emphasis":
        out.push(
          ...inlineToJson(node.children, source, [...marks, { type: "italic" }])
        );
        break;
      case "delete":
        out.push(
          ...inlineToJson(node.children, source, [...marks, { type: "strike" }])
        );
        break;
      case "link":
        out.push(
          ...inlineToJson(node.children, source, [
            ...marks,
            {
              attrs: { href: node.url, title: node.title ?? null },
              type: "link",
            },
          ])
        );
        break;
      case "mdxJsxTextElement": {
        const element = node as MdxJsxTextElement;
        const first = element.children[0]?.position?.start.offset;
        const last = element.children.at(-1)?.position?.end.offset;
        const start = element.position?.start.offset;
        const end = element.position?.end.offset;
        if (
          first === undefined ||
          last === undefined ||
          start === undefined ||
          end === undefined
        ) {
          out.push({
            attrs: { raw: sliceOf(node, source) },
            marks: marks.length ? marks : undefined,
            type: "jsxInline",
          });
          break;
        }
        const mark: JsonMark = {
          attrs: {
            close: source.slice(last, end),
            name: element.name ?? "",
            open: source.slice(start, first),
          },
          type: "jsx",
        };
        out.push(
          ...inlineToJson(element.children as PhrasingContent[], source, [
            ...marks,
            mark,
          ])
        );
        break;
      }
      default:
        out.push({
          attrs: { raw: sliceOf(node, source) },
          marks: marks.length ? marks : undefined,
          type: "jsxInline",
        });
    }
  }
  return out;
}

export function sliceOf(
  node: { position?: { start: { offset?: number }; end: { offset?: number } } },
  source: string
) {
  return source.slice(
    node.position?.start.offset ?? 0,
    node.position?.end.offset ?? 0
  );
}
