import type { Smartypants } from "./markdown";

export interface SnippetProp {
  default?: boolean | number | string;
  name: string;
  options?: string[];
  type: "boolean" | "enum" | "number" | "string";
}

export interface HighlightToken {
  className?: string;
  color?: string;
  end: number;
  start: number;
}

export interface Snippet {
  name: string;
  props?: SnippetProp[];
  source: string;
}

export const COMPONENT_REGISTRY: Record<string, Snippet> = {
  Callout: {
    name: "Callout",
    props: [
      {
        default: "info",
        name: "type",
        options: ["info", "warn", "error", "tip"],
        type: "enum",
      },
      { default: "", name: "title", type: "string" },
    ],
    source: '<Callout type="info">\n  Note\n</Callout>',
  },
  Card: {
    name: "Card",
    props: [
      { default: "Card title", name: "title", type: "string" },
      { default: "/", name: "href", type: "string" },
    ],
    source: '<Card title="Card title" href="/">\n  Description\n</Card>',
  },
  Tabs: {
    name: "Tabs",
    props: [{ default: "npm,pnpm", name: "items", type: "string" }],
    source:
      '<Tabs items={["npm", "pnpm"]}>\n  <Tab value="npm">npm i onpage</Tab>\n  <Tab value="pnpm">pnpm add onpage</Tab>\n</Tabs>',
  },
};

export interface OnpageOptions {
  /** Optional server-side code highlighter returning token spans for the editor. */
  highlight?: (
    code: string,
    language: string,
    meta?: string
  ) => Promise<HighlightToken[] | null> | HighlightToken[] | null;
  /** Inline JSX the toolbar can wrap a selection in, e.g. a font. */
  marks?: { name: string; tag: string; className: string }[];
  /** The options you pass to `remark-smartypants`, so the editor shows the same punctuation the page does. */
  smartypants?: Smartypants;
  /** Blocks offered in the `/` menu, inserted verbatim. */
  snippets?: { name: string; props?: SnippetProp[]; source: string }[];
  uploads?: { folder?: string; url?: string };
}

export function uploadsUrl(options: OnpageOptions): string | null {
  if (!options.uploads) {
    return null;
  }
  const base = (options.uploads.url ?? "/uploads").replace(/^\/+|\/+$/g, "");
  return base ? `/${base}` : null;
}

export function uploadsProxy(
  sidecar: string,
  options: OnpageOptions
): { destination: string; source: string } | null {
  const base = uploadsUrl(options);
  return base
    ? { destination: `${sidecar}${base}/:file*`, source: `${base}/:file*` }
    : null;
}

export interface ClientConfig {
  marks: NonNullable<OnpageOptions["marks"]>;
  smartypants: Smartypants;
  snippets: NonNullable<OnpageOptions["snippets"]>;
}

/** The options with defaults filled in, as the client uses them. */
export function clientConfig(options: OnpageOptions): ClientConfig {
  return {
    marks: options.marks ?? [],
    smartypants: options.smartypants ?? false,
    snippets: options.snippets ?? [],
  };
}
