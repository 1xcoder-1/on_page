import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { parseMdx } from "../shared/markdown";

export interface PastedCode {
  language: string | null;
  value: string;
}

const LANGUAGE_KEYWORDS: Record<string, ReadonlySet<string>> = {
  bash: new Set([
    "case",
    "do",
    "done",
    "elif",
    "else",
    "esac",
    "fi",
    "for",
    "function",
    "if",
    "in",
    "local",
    "readonly",
    "return",
    "then",
    "while",
  ]),
  css: new Set(["important"]),
  diff: new Set(),
  html: new Set(["doctype"]),
  js: new Set([
    "as",
    "async",
    "await",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "debugger",
    "default",
    "delete",
    "do",
    "else",
    "export",
    "extends",
    "finally",
    "for",
    "from",
    "function",
    "if",
    "import",
    "in",
    "instanceof",
    "let",
    "new",
    "of",
    "return",
    "static",
    "switch",
    "throw",
    "try",
    "typeof",
    "var",
    "void",
    "while",
    "yield",
  ]),
  json: new Set(),
  jsx: new Set([
    "as",
    "async",
    "await",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "debugger",
    "default",
    "delete",
    "do",
    "else",
    "export",
    "extends",
    "finally",
    "for",
    "from",
    "function",
    "if",
    "import",
    "in",
    "instanceof",
    "let",
    "new",
    "of",
    "return",
    "static",
    "switch",
    "throw",
    "try",
    "typeof",
    "var",
    "void",
    "while",
    "yield",
  ]),
  md: new Set(),
  mdx: new Set(),
  py: new Set([
    "and",
    "as",
    "assert",
    "async",
    "await",
    "break",
    "class",
    "continue",
    "def",
    "del",
    "elif",
    "else",
    "except",
    "finally",
    "for",
    "from",
    "global",
    "if",
    "import",
    "in",
    "is",
    "lambda",
    "nonlocal",
    "not",
    "or",
    "pass",
    "raise",
    "return",
    "try",
    "while",
    "with",
    "yield",
  ]),
  python: new Set([
    "and",
    "as",
    "assert",
    "async",
    "await",
    "break",
    "class",
    "continue",
    "def",
    "del",
    "elif",
    "else",
    "except",
    "finally",
    "for",
    "from",
    "global",
    "if",
    "import",
    "in",
    "is",
    "lambda",
    "nonlocal",
    "not",
    "or",
    "pass",
    "raise",
    "return",
    "try",
    "while",
    "with",
    "yield",
  ]),
  sh: new Set([
    "case",
    "do",
    "done",
    "elif",
    "else",
    "esac",
    "fi",
    "for",
    "function",
    "if",
    "in",
    "local",
    "readonly",
    "return",
    "then",
    "while",
  ]),
  sql: new Set([
    "and",
    "as",
    "by",
    "case",
    "create",
    "delete",
    "distinct",
    "drop",
    "else",
    "end",
    "from",
    "group",
    "having",
    "insert",
    "into",
    "join",
    "left",
    "limit",
    "not",
    "on",
    "or",
    "order",
    "right",
    "select",
    "set",
    "table",
    "then",
    "update",
    "values",
    "when",
    "where",
  ]),
  ts: new Set([
    "abstract",
    "any",
    "as",
    "async",
    "await",
    "boolean",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "debugger",
    "declare",
    "default",
    "delete",
    "do",
    "else",
    "enum",
    "export",
    "extends",
    "false",
    "finally",
    "for",
    "from",
    "function",
    "if",
    "implements",
    "import",
    "in",
    "instanceof",
    "interface",
    "keyof",
    "let",
    "module",
    "namespace",
    "never",
    "new",
    "null",
    "number",
    "of",
    "private",
    "protected",
    "public",
    "readonly",
    "return",
    "static",
    "string",
    "super",
    "switch",
    "this",
    "throw",
    "true",
    "try",
    "type",
    "typeof",
    "undefined",
    "var",
    "void",
    "while",
    "yield",
  ]),
  tsx: new Set([
    "abstract",
    "any",
    "as",
    "async",
    "await",
    "boolean",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "debugger",
    "declare",
    "default",
    "delete",
    "do",
    "else",
    "enum",
    "export",
    "extends",
    "false",
    "finally",
    "for",
    "from",
    "function",
    "if",
    "implements",
    "import",
    "in",
    "instanceof",
    "interface",
    "keyof",
    "let",
    "module",
    "namespace",
    "never",
    "new",
    "null",
    "number",
    "of",
    "private",
    "protected",
    "public",
    "readonly",
    "return",
    "static",
    "string",
    "super",
    "switch",
    "this",
    "throw",
    "true",
    "try",
    "type",
    "typeof",
    "undefined",
    "var",
    "void",
    "while",
    "yield",
  ]),
  yaml: new Set(["false", "no", "null", "true", "yes"]),
};

const COMMON_KEYWORDS = new Set([
  "async",
  "await",
  "break",
  "class",
  "const",
  "else",
  "false",
  "for",
  "function",
  "if",
  "let",
  "new",
  "null",
  "return",
  "this",
  "throw",
  "true",
  "try",
  "var",
  "while",
]);

const TOKEN =
  /\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*/g;
const GENERIC_CODE =
  /(?:=>|\b(?:const|let|var|function|class|interface|type|return|import|export|def|async|await|SELECT|FROM)\b|^\s*(?:[$#>]\s|npm\s|pnpm\s|git\s|<\/?[A-Za-z][\w.-]*\b))/m;
const MULTILINE_CODE = /[{};=]/;

export function codeFromPaste(source: string): PastedCode | null {
  const value = source.replace(/\r\n?/g, "\n");
  if (/^https?:\/\/\S+$/i.test(value.trim())) {
    return null;
  }
  const tree = parseMdx(value);
  if (tree.children.length === 1 && tree.children[0]?.type === "code") {
    const node = tree.children[0];
    return { language: node.lang ?? null, value: node.value };
  }
  const isMultiline = value.includes("\n");
  if (
    !GENERIC_CODE.test(value) &&
    !(isMultiline && MULTILINE_CODE.test(value))
  ) {
    return null;
  }
  return {
    language: inferLanguage(value),
    value: value.endsWith("\n") ? value.slice(0, -1) : value,
  };
}

export function codeBlockPlugins() {
  return [highlightCode(), pasteCode()];
}

function highlightCode() {
  let previousDoc: unknown;
  let previousDecorations = DecorationSet.empty;
  return new Plugin({
    props: {
      decorations(state) {
        if (state.doc === previousDoc) {
          return previousDecorations;
        }
        previousDoc = state.doc;
        const decorations: Decoration[] = [];
        state.doc.descendants((node, position) => {
          if (node.type.name !== "codeBlock") {
            return;
          }
          const text = node.textContent;
          const meta = parseCodeMeta(
            typeof node.attrs.meta === "string" ? node.attrs.meta : null
          );
          decorations.push(
            Decoration.node(position, position + node.nodeSize, {
              class: "onpage-code-shell",
            }),
            Decoration.widget(position + 1, () => copyButton(text), {
              side: -2,
            })
          );
          if (meta.title) {
            const titleText = meta.title;
            decorations.push(
              Decoration.widget(position + 1, () => codeTitle(titleText), {
                side: -3,
              })
            );
          }
          const lineStarts = [0];
          for (const match of text.matchAll(/\n/g)) {
            lineStarts.push((match.index ?? 0) + 1);
          }
          for (let index = 0; index < lineStarts.length; index++) {
            const number = index + 1;
            const startOffset = lineStarts[index] ?? 0;
            const endOffset =
              index + 1 < lineStarts.length
                ? (lineStarts[index + 1] ?? text.length) - 1
                : text.length;
            const highlighted = meta.lines.has(number);
            decorations.push(
              Decoration.widget(
                position + 1 + startOffset,
                () => lineNumber(number, highlighted),
                { side: -1 }
              )
            );
            if (highlighted && endOffset > startOffset) {
              decorations.push(
                Decoration.inline(
                  position + 1 + startOffset,
                  position + 1 + endOffset,
                  { class: "onpage-code-line-highlight" }
                )
              );
            }
          }
          const language = String(node.attrs.language ?? "").toLowerCase();
          const keywords = LANGUAGE_KEYWORDS[language] ?? COMMON_KEYWORDS;
          for (const match of text.matchAll(TOKEN)) {
            const token = match[0];
            const start = match.index;
            const kind = tokenKind(token, keywords, language);
            if (kind && start !== undefined) {
              decorations.push(
                Decoration.inline(
                  position + 1 + start,
                  position + 1 + start + token.length,
                  {
                    class: `onpage-code-${kind}`,
                  }
                )
              );
            }
          }
        });
        previousDecorations = DecorationSet.create(state.doc, decorations);
        return previousDecorations;
      },
    },
  });
}

function lineNumber(value: number, highlighted = false) {
  const span = document.createElement("span");
  span.className = highlighted
    ? "onpage-code-line-number onpage-code-line-highlight"
    : "onpage-code-line-number";
  span.contentEditable = "false";
  span.setAttribute("aria-hidden", "true");
  span.textContent = String(value);
  return span;
}

function codeTitle(value: string) {
  const span = document.createElement("div");
  span.className = "onpage-code-title";
  span.contentEditable = "false";
  span.textContent = value;
  return span;
}

export function parseCodeMeta(meta: string | null): {
  lines: Set<number>;
  title: string | null;
} {
  const lines = new Set<number>();
  if (!meta) {
    return { lines, title: null };
  }
  const titleMatch = /\btitle=(?:"([^"]*)"|'([^']*)')/.exec(meta);
  const title = titleMatch?.[1] ?? titleMatch?.[2] ?? null;
  for (const rangeMatch of meta.matchAll(/\{([0-9,\s-]+)\}/g)) {
    const parts = (rangeMatch[1] ?? "").split(",");
    for (const part of parts) {
      const trimmed = part.trim();
      const span = /^(\d+)-(\d+)$/.exec(trimmed);
      if (span) {
        const start = Number(span[1]);
        const end = Number(span[2]);
        for (let n = start; n <= end && n - start < 500; n++) {
          lines.add(n);
        }
      } else if (/^\d+$/.test(trimmed)) {
        lines.add(Number(trimmed));
      }
    }
  }
  return { lines, title };
}

function copyButton(text: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "onpage-code-copy";
  button.contentEditable = "false";
  button.setAttribute("aria-label", "Copy code");
  button.textContent = "Copy";
  let reset: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      button.textContent = "Copy";
    }, 1400);
  });
  return button;
}

function pasteCode() {
  return new Plugin({
    props: {
      handlePaste(view, event, slice) {
        if (view.state.selection.$from.parent.type.name === "codeBlock") {
          return false;
        }
        const first = slice.content.firstChild;
        if (
          slice.content.childCount === 1 &&
          first?.type.name === "codeBlock"
        ) {
          return false;
        }
        const source = event.clipboardData?.getData("text/plain");
        if (!source) {
          return false;
        }
        const code = codeFromPaste(source);
        if (!code) {
          return false;
        }
        const type = view.state.schema.nodes.codeBlock;
        const content = code.value ? view.state.schema.text(code.value) : null;
        const block = type.create(
          { language: code.language, meta: null },
          content
        );
        view.dispatch(
          view.state.tr.replaceSelectionWith(block).scrollIntoView()
        );
        return true;
      },
    },
  });
}

function tokenKind(
  token: string,
  keywords: ReadonlySet<string>,
  language: string
): string | null {
  if (/^(?:\/\/|\/\*|<!--)/.test(token)) {
    return "comment";
  }
  if (/^["'`]/.test(token)) {
    return "string";
  }
  if (/^\d/.test(token)) {
    return "number";
  }
  const lower = token.toLowerCase();
  if (keywords.has(lower)) {
    return "keyword";
  }
  if (["false", "null", "true", "undefined"].includes(lower)) {
    return "literal";
  }
  if (language === "json" && /^[A-Za-z_$]/.test(token)) {
    return "property";
  }
  return null;
}

function inferLanguage(source: string): string | null {
  const value = source.trim();
  if (/^(?:\{|\[)/.test(value)) {
    try {
      JSON.parse(value);
      return "json";
    } catch {
      return null;
    }
  }
  if (
    /^\s*(?:import\s+.+\s+from\s+|interface\s+|type\s+\w+\s*=|:\s*(?:string|number|boolean)\b)/m.test(
      value
    )
  ) {
    return "ts";
  }
  if (/^\s*(?:const|let|var|function|class|export|import)\b|=>/.test(value)) {
    return "js";
  }
  if (/^\s*(?:def\s+\w+\s*\(|from\s+\w+\s+import\s+|print\s*\()/m.test(value)) {
    return "python";
  }
  if (/^\s*(?:SELECT|INSERT|UPDATE|DELETE)\b/im.test(value)) {
    return "sql";
  }
  if (/<\/?[A-Za-z][\w.-]*(?:\s|>|\/)/.test(value)) {
    return "html";
  }
  if (/^[\w.#][^\n{}]*\{[\s\S]*:[^\n{}]+;?/m.test(value)) {
    return "css";
  }
  if (/^\s*(?:[$#>]\s|npm\s|pnpm\s|git\s)/m.test(value)) {
    return "bash";
  }
  return null;
}
