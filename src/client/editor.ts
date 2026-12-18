import {
  type AnyExtension,
  type Editor,
  Extension,
  InputRule,
  Mark,
  Node,
} from "@tiptap/core";
import Bold from "@tiptap/extension-bold";
import Code from "@tiptap/extension-code";
import CodeBlock from "@tiptap/extension-code-block";
import Document from "@tiptap/extension-document";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import Paragraph from "@tiptap/extension-paragraph";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import Text from "@tiptap/extension-text";
import Typography from "@tiptap/extension-typography";
import {
  Dropcursor,
  Gapcursor,
  Placeholder,
  UndoRedo,
} from "@tiptap/extensions";
import type { DOMOutputSpec, NodeType } from "@tiptap/pm/model";
import { Plugin, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import Suggestion from "@tiptap/suggestion";
import type { ClientConfig } from "../shared/config";
import { LINE_BREAK } from "../shared/markdown";
import { codeBlockPlugins } from "./code-block";
import { moveCurrentBlock, type SlashState, spacerInPlace } from "./commands";
import { imageInput } from "./images";
import { createListExtensions } from "./lists";
import { jsxBlockPreview, type Rendered, type Templates } from "./templates";

const blockId = {
  id: { default: null, keepOnSplit: false, rendered: false },
};

export interface SlashHandlers {
  onChange: (slash: SlashState | null) => void;
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export interface EditorOptions {
  config: ClientConfig;
  onError?: (message: string) => void;
  slash: SlashHandlers;
  spacers: boolean;
  templates: Templates;
  upload?: (file: File) => Promise<{ url: string }>;
}

export function createExtensions({
  templates,
  config,
  slash,
  spacers,
  upload,
  onError,
}: EditorOptions): AnyExtension[] {
  const spec = (rendered: Rendered) => rendered as unknown as DOMOutputSpec;

  return [
    Document,
    Text,
    Paragraph.extend({
      addAttributes: () => blockId,
      renderHTML: () => spec(templates.block("p")),
    }),
    Heading.extend({
      addAttributes: () => ({
        ...blockId,
        level: { default: 2, rendered: false },
      }),
      renderHTML: ({ node }) =>
        spec(templates.block(`h${node.attrs.level}` as "h2")),
    }).configure({ levels: [1, 2, 3, 4, 5, 6] }),
    CodeBlock.extend({
      addAttributes: () => ({
        ...blockId,
        language: { default: null, rendered: false },
        meta: { default: null, rendered: false },
      }),
      renderHTML: () => spec(templates.block("pre")),
    }).configure({ enableTabIndentation: true }),
    Extension.create({
      addProseMirrorPlugins: () => codeBlockPlugins(),
      name: "onpageCodeBlock",
    }),
    ...createListExtensions({ blockId, spec, templates }),
    Node.create({
      addAttributes: () => blockId,
      addInputRules() {
        return [quoteInputRule(this.type)];
      },
      content: "block+",
      defining: true,
      group: "block",
      name: "blockquote",
      renderHTML: () => spec(templates.block("blockquote")),
    }),
    Table.extend({
      addAttributes: () => blockId,
      renderHTML: () => spec(templates.block("table")),
    }).configure({
      allowTableNodeSelection: false,
      lastColumnResizable: false,
      resizable: false,
    }),
    TableRow,
    TableCell,
    TableHeader,
    Node.create({
      addAttributes: () => ({
        alt: { default: null },
        src: { default: null },
        title: { default: null },
      }),
      atom: true,
      draggable: true,
      group: "inline",
      inline: true,
      name: "image",
      parseHTML: () => [
        {
          getAttrs: (element) => ({
            alt: element.getAttribute("alt") ?? "",
            src: element.getAttribute("src"),
            title: element.getAttribute("title") ?? "",
          }),
          tag: "img[src]",
        },
      ],
      renderHTML: ({ node }) => [
        "img",
        {
          alt: node.attrs.alt ?? "",
          "data-onpage-image": "",
          src: node.attrs.src,
          title: node.attrs.title ?? "",
        },
      ],
      selectable: true,
    }),
    Node.create({
      addAttributes: () => ({ id: { default: null, rendered: false } }),
      atom: true,
      group: "inline",
      inline: true,
      name: "imageUpload",
      renderHTML: () => [
        "span",
        { "data-onpage-upload": "", role: "status" },
        "Uploading image…",
      ],
      selectable: false,
    }),
    Node.create({
      addAttributes: () => ({
        ...blockId,
        auto: { default: false, rendered: false },
        raw: { default: LINE_BREAK, rendered: false },
      }),
      addInputRules() {
        return [
          new InputRule({
            find: /^<br\s?\/>$/,
            handler: ({ state, range }) => {
              const $from = state.doc.resolve(range.from);
              if ($from.depth !== 1 || $from.parent.type.name !== "paragraph") {
                return null;
              }
              spacerInPlace(state.tr, $from);
            },
          }),
        ];
      },
      atom: true,
      group: "block",
      name: "spacer",
      renderHTML: () => ["div", { "data-onpage-spacer": "" }, ["br"]],
      selectable: true,
    }),
    Node.create({
      addAttributes: () => blockId,
      atom: true,
      group: "block",
      name: "horizontalRule",
      parseHTML: () => [{ tag: "hr" }],
      renderHTML: () => ["hr"],
      selectable: true,
    }),
    Node.create({
      addAttributes: () => ({
        ...blockId,
        identifier: { default: "" },
        label: { default: "" },
      }),
      content: "block+",
      group: "block",
      name: "footnote",
      renderHTML: ({ node }) => [
        "div",
        { "data-footnote": node.attrs.label || node.attrs.identifier },
        0,
      ],
    }),
    Node.create({
      addAttributes: () => ({
        identifier: { default: "" },
        label: { default: "" },
      }),
      atom: true,
      group: "inline",
      inline: true,
      name: "footnoteReference",
      renderHTML: ({ node }) => [
        "sup",
        { "data-footnote-ref": node.attrs.identifier },
        `[${node.attrs.label || node.attrs.identifier}]`,
      ],
    }),
    Node.create({
      addAttributes: () => ({
        ...blockId,
        meta: { default: null },
      }),
      code: true,
      content: "text*",
      group: "block",
      name: "math",
      renderHTML: () => ["pre", { "data-math": "" }, ["code", 0]],
    }),
    Node.create({
      addAttributes: () => ({
        value: { default: "" },
      }),
      atom: true,
      group: "inline",
      inline: true,
      name: "inlineMath",
      renderHTML: ({ node }) => [
        "code",
        { "data-inline-math": "" },
        String(node.attrs.value ?? ""),
      ],
    }),
    Node.create({
      addAttributes: () => blockId,
      code: true,
      content: "text*",
      group: "block",
      name: "htmlBlock",
      renderHTML: () => ["pre", { "data-html-block": "" }, ["code", 0]],
    }),
    Node.create({
      addAttributes: () => blockId,
      content: "(definitionTerm | definitionDescription)+",
      group: "block",
      name: "definitionList",
      renderHTML: () => ["dl", 0],
    }),
    Node.create({
      content: "inline*",
      name: "definitionTerm",
      renderHTML: () => ["dt", 0],
    }),
    Node.create({
      content: "block+",
      name: "definitionDescription",
      renderHTML: () => ["dd", 0],
    }),
    Node.create({
      addAttributes: () => ({
        ...blockId,
        raw: { default: "", rendered: false },
      }),
      atom: true,
      draggable: true,
      group: "block",
      name: "jsxBlock",
      renderHTML: ({ node }) => spec(jsxBlockPreview(node.attrs.raw)),
      selectable: true,
    }),
    Node.create({
      addAttributes: () => ({
        ...blockId,
        close: { default: "" },
        open: { default: "" },
      }),
      content: "block+",
      group: "block",
      name: "jsxContainer",
      renderHTML: () => ["div", { "data-onpage-jsx-container": "" }, 0],
    }),
    Node.create({
      addAttributes: () => ({ raw: { default: "", rendered: false } }),
      atom: true,
      group: "inline",
      inline: true,
      name: "jsxInline",
      renderHTML: ({ node }) => {
        const raw: string = node.attrs.raw;
        const rendered = templates.component(raw);
        if (rendered) {
          return spec(rendered);
        }
        const name = /^<([\w.]+)/.exec(raw)?.[1];
        return [
          "span",
          { "data-onpage-jsx-inline": "", title: raw },
          name ? `‹${name}›` : raw,
        ];
      },
      selectable: true,
    }),
    Bold.extend({ renderHTML: () => spec(templates.mark("strong")) }),
    Italic.extend({ renderHTML: () => spec(templates.mark("em")) }),
    Mark.create({
      name: "strike",
      renderHTML: () => spec(templates.mark("strike")),
    }),
    Code.extend({
      excludes: "",
      renderHTML: () => spec(templates.mark("code")),
    }),
    Link.extend({
      renderHTML: ({ mark }) => {
        const rendered = templates.mark("a");
        rendered.dom.setAttribute("href", mark.attrs.href);
        return spec(rendered);
      },
    }).configure({ autolink: false, linkOnPaste: true, openOnClick: false }),
    Mark.create({
      addAttributes: () => ({
        close: { default: "", rendered: false },
        name: { default: "", rendered: false },
        open: { default: "", rendered: false },
      }),
      excludes: "",
      inclusive: false,
      name: "jsx",
      renderHTML: ({ mark }) => {
        const configured = config.marks.find(
          (m) => markOpen(m) === mark.attrs.open
        );
        if (configured) {
          return [configured.tag, { class: configured.className }, 0];
        }
        const rendered = templates.componentMark(mark.attrs.open);
        if (rendered) {
          return spec(rendered);
        }
        return [
          "span",
          {
            "data-onpage-jsx": mark.attrs.name,
            title: `${mark.attrs.open}…${mark.attrs.close}`,
          },
          0,
        ];
      },
    }),
    ...(config.smartypants && config.smartypants.quotes !== false
      ? [quotesAsTyped(config.smartypants.ellipses !== false)]
      : []),
    ...(upload
      ? [
          Extension.create({
            addProseMirrorPlugins: () => [
              imageInput({
                onError: onError ?? (() => undefined),
                upload,
              }),
            ],
            name: "onpageImages",
          }),
        ]
      : []),
    UndoRedo,
    Dropcursor.configure({
      color: "var(--onpage-outline, oklch(74.6% 0.16 232.661))",
      width: 2,
    }),
    Gapcursor,
    Placeholder.configure({
      placeholder: ({ node }) =>
        node.type.name === "paragraph"
          ? "Write, or press / for blocks. Shift+Enter adds a line break."
          : "",
      showOnlyCurrent: true,
    }),
    Extension.create({
      addProseMirrorPlugins() {
        return [slashSuggestion(this.editor, slash), toggleTasks()];
      },
      name: "onpageSlash",
      priority: 1000,
    }),
    Extension.create({
      addKeyboardShortcuts() {
        return {
          Backspace: ({ editor }) => {
            const { $from, empty } = editor.state.selection;
            if (!empty || $from.parentOffset !== 0) {
              return false;
            }
            if (
              $from.depth === 2 &&
              $from.node(1).type.name === "blockquote" &&
              $from.index(1) === 0
            ) {
              const start = $from.before(1);
              const end = $from.after(1);
              const { tr } = editor.state;
              tr.replaceWith(start, end, $from.node(1).content);
              tr.setSelection(TextSelection.near(tr.doc.resolve(start + 1)));
              editor.view.dispatch(tr);
              return true;
            }
            if ($from.depth !== 1) {
              return false;
            }
            const before = $from.before();
            const previous = editor.state.doc.resolve(before).nodeBefore;
            if (previous?.type.name !== "spacer") {
              return false;
            }
            return editor
              .chain()
              .command(({ tr }) => {
                tr.delete(before - previous.nodeSize, before);
                return true;
              })
              .joinBackward()
              .run();
          },
          Enter: ({ editor }) => spacers && splitWithSpacer(editor, true),
          "Mod-Shift-ArrowDown": ({ editor }) => moveCurrentBlock(editor, 1),
          "Mod-Shift-ArrowUp": ({ editor }) => moveCurrentBlock(editor, -1),
          "Shift-Enter": ({ editor }) => splitWithSpacer(editor, false),
        };
      },
      name: "onpageKeys",
    }),
  ];
}

function quoteInputRule(quote: NodeType) {
  return new InputRule({
    find: /^>\s$/,
    handler: ({ state, range }) => {
      const $from = state.doc.resolve(range.from);
      if ($from.parent.type.name !== "paragraph") {
        return null;
      }
      const { tr } = state;
      const start = $from.before();
      const content = $from.parent.content.cut(range.to - $from.start());
      tr.replaceWith(
        start,
        $from.after(),
        quote.create(null, state.schema.nodes.paragraph.create(null, content))
      );
      tr.setSelection(TextSelection.near(tr.doc.resolve(start + 2)));
    },
  });
}

function toggleTasks() {
  return new Plugin({
    props: {
      decorations(state) {
        const decorations: Decoration[] = [];
        state.doc.descendants((node, pos) => {
          if (node.type.name === "listItem" && node.attrs.checked !== null) {
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = Boolean(node.attrs.checked);
            decorations.push(Decoration.widget(pos + 2, input, { side: -1 }));
          }
        });
        return DecorationSet.create(state.doc, decorations);
      },
      handleDOMEvents: {
        mousedown: (view, event) => {
          const target = event.target as HTMLElement;
          if (
            !(target instanceof HTMLInputElement) ||
            target.type !== "checkbox"
          ) {
            return false;
          }
          const item = target.closest("li");
          if (!item) {
            return false;
          }
          event.preventDefault();
          const pos = view.posAtDOM(item, 0) - 1;
          const $pos = view.state.doc.resolve(pos);
          const node = $pos.nodeAfter;
          if (!node || node.type.name !== "listItem") {
            return true;
          }
          view.dispatch(
            view.state.tr.setNodeMarkup(pos, null, {
              ...node.attrs,
              checked: !node.attrs.checked,
            })
          );
          return true;
        },
      },
    },
  });
}

function slashSuggestion(editor: Editor, slash: SlashHandlers) {
  const toState = (props: {
    query: string;
    range: SlashState["range"];
    clientRect?: (() => DOMRect | null) | null;
  }): SlashState => ({
    query: props.query,
    range: props.range,
    rect: () => props.clientRect?.() ?? null,
  });
  return Suggestion({
    allow: ({ state, range }) => {
      const $from = state.doc.resolve(range.from);
      return $from.depth === 1 && $from.parent.type.name === "paragraph";
    },
    allowSpaces: true,
    char: "/",
    decorationClass: "onpage-slash",
    decorationEmptyClass: "onpage-slash-empty",
    editor,
    render: () => ({
      onExit: () => slash.onChange(null),
      onKeyDown: ({ event }) => slash.onKeyDown(event),
      onStart: (props) => slash.onChange(toState(props)),
      onUpdate: (props) => slash.onChange(toState(props)),
    }),
    startOfLine: true,
  });
}

function quotesAsTyped(ellipsis: boolean) {
  const off = [
    "emDash",
    "leftArrow",
    "rightArrow",
    "copyright",
    "trademark",
    "servicemark",
    "registeredTrademark",
    "oneHalf",
    "plusMinus",
    "notEqual",
    "laquo",
    "raquo",
    "multiplication",
    "superscriptTwo",
    "superscriptThree",
    "oneQuarter",
    "threeQuarters",
  ];
  return Typography.configure({
    ...Object.fromEntries(off.map((rule) => [rule, false])),
    ...(ellipsis ? {} : { ellipsis: false }),
  });
}

function splitWithSpacer(editor: Editor, auto: boolean): boolean {
  const { $from, empty } = editor.state.selection;
  if (
    !empty ||
    $from.depth !== 1 ||
    $from.parent.type.name !== "paragraph" ||
    $from.parent.content.size === 0
  ) {
    return false;
  }
  return editor
    .chain()
    .splitBlock()
    .command(({ tr }) => {
      tr.insert(
        tr.selection.$from.before(),
        editor.schema.nodes.spacer.create({ auto })
      );
      return true;
    })
    .run();
}

export function markOpen(mark: { tag: string; className: string }): string {
  return `<${mark.tag} className="${mark.className}">`;
}
