import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import { parseMdx } from "./markdown";

export interface JsxTagInfo {
  name: string;
  props: Record<string, boolean | string>;
}

export function readJsxProps(raw: string): JsxTagInfo | null {
  const tree = parseMdx(raw);
  const first = tree.children[0];
  if (first?.type !== "mdxJsxFlowElement" || !first.name) {
    return null;
  }
  const props: Record<string, boolean | string> = {};
  for (const attr of first.attributes) {
    if (attr.type !== "mdxJsxAttribute") {
      continue;
    }
    if (attr.value === null || attr.value === undefined) {
      props[attr.name] = true;
    } else if (typeof attr.value === "string") {
      props[attr.name] = attr.value;
    }
  }
  return { name: first.name, props };
}

export function writeJsxProps(
  raw: string,
  props: Record<string, boolean | string>
): string {
  const tree = parseMdx(raw);
  const first = tree.children[0] as MdxJsxFlowElement | undefined;
  if (first?.type !== "mdxJsxFlowElement" || !first.name) {
    return raw;
  }
  const attrs = serializeAttrs(first, props);
  const head = attrs.length
    ? `<${first.name} ${attrs.join(" ")}`
    : `<${first.name}`;
  if (first.children.length === 0) {
    return `${head} />`;
  }
  const firstChild = first.children[0]?.position?.start.offset;
  const lastChild = first.children.at(-1)?.position?.end.offset;
  if (firstChild === undefined || lastChild === undefined) {
    return `${head} />`;
  }
  const end = first.position?.end.offset ?? raw.length;
  return `${head}>${raw.slice(firstChild, lastChild)}${raw.slice(lastChild, end)}`;
}

function serializeAttrs(
  first: MdxJsxFlowElement,
  props: Record<string, boolean | string>
): string[] {
  const attrs: string[] = [];
  const seen = new Set<string>();
  for (const attr of first.attributes) {
    if (attr.type !== "mdxJsxAttribute") {
      continue;
    }
    seen.add(attr.name);
    const next = Object.hasOwn(props, attr.name)
      ? formatAttr(attr.name, props[attr.name])
      : null;
    if (next) {
      attrs.push(next);
    }
  }
  for (const [key, value] of Object.entries(props)) {
    const next = seen.has(key) ? null : formatAttr(key, value);
    if (next) {
      attrs.push(next);
    }
  }
  return attrs;
}

function formatAttr(
  name: string,
  value: boolean | string | undefined
): string | null {
  if (value === false || value === undefined) {
    return null;
  }
  if (value === true) {
    return name;
  }
  return `${name}=${JSON.stringify(value)}`;
}
