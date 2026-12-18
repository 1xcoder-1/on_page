import { Document, isMap, isScalar, parseDocument, Scalar } from "yaml";

export interface Frontmatter {
  end: number;
  text: string;
  values: Record<string, string>;
}

const FENCE = /^---\r?\n(?:([\s\S]*?)\r?\n)?---(?=\r?\n|$)/;
const NEEDS_QUOTES = /^(?:\d+(?:\.\d+)?|yes|no|true|false|null|on|off|~)$/i;

function toScalar(value: string): Scalar {
  const scalar = new Scalar(value);
  const needsQuotes =
    value === "" || NEEDS_QUOTES.test(value) || /[:#"']|^\s|\s$|\n/.test(value);
  scalar.type = needsQuotes ? Scalar.QUOTE_DOUBLE : Scalar.PLAIN;
  return scalar;
}

function scalarString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

export function readFrontmatter(source: string): Frontmatter | null {
  const match = FENCE.exec(source);
  if (!match) {
    return null;
  }
  const values: Record<string, string> = {};
  const doc = parseDocument(match[1] ?? "");
  if (isMap(doc.contents)) {
    for (const pair of doc.contents.items) {
      if (isScalar(pair.key) && isScalar(pair.value)) {
        const key = scalarString(pair.key.value);
        if (key) {
          values[key] = scalarString(pair.value.value);
        }
      }
    }
  }
  return { end: match[0].length, text: match[0], values };
}

function createFrontmatter(
  values: Record<string, string>,
  gone: Set<string>
): string {
  const doc = new Document({});
  for (const [key, value] of Object.entries(values)) {
    if (!gone.has(key)) {
      doc.set(key, toScalar(value));
    }
  }
  const body = doc.toString({ lineWidth: 0 }).trimEnd();
  return body && body !== "{}" ? `---\n${body}\n---` : "";
}

export function writeFrontmatter(
  existing: { text: string },
  values: Record<string, string>,
  removed: string[] = []
): string {
  const gone = new Set(removed);
  if (!existing.text) {
    return createFrontmatter(values, gone);
  }

  const match = FENCE.exec(existing.text);
  const inner = match?.[1] ?? "";
  const doc = parseDocument(inner);
  const original = readFrontmatter(existing.text)?.values ?? {};
  let changed = false;

  for (const key of gone) {
    if (doc.has(key)) {
      doc.delete(key);
      changed = true;
    }
  }

  for (const [key, value] of Object.entries(values)) {
    if (gone.has(key)) {
      continue;
    }
    if (!Object.hasOwn(original, key) || value !== original[key]) {
      doc.set(key, toScalar(value));
      changed = true;
    }
  }

  if (!changed) {
    return existing.text;
  }

  if (!isMap(doc.contents) || doc.contents.items.length === 0) {
    return "";
  }

  const body = doc.toString({ lineWidth: 0 }).trimEnd();
  return body ? `---\n${body}\n---` : "";
}
