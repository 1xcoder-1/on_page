import { type Attributes, InputRule, Node } from "@tiptap/core";
import type {
  DOMOutputSpec,
  NodeType,
  Node as PMNode,
  ResolvedPos,
} from "@tiptap/pm/model";
import {
  liftListItem,
  sinkListItem,
  splitListItem,
} from "@tiptap/pm/schema-list";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import type { Rendered, Templates } from "./templates";

export type BulletMarker = "-" | "*" | "+";
export type OrderedMarker = "." | ")";

export type ListAttrs =
  | { marker: BulletMarker; ordered: false; spread: boolean }
  | {
      increment: boolean;
      marker: OrderedMarker;
      ordered: true;
      spread: boolean;
      start: number;
    };

export function createListExtensions({
  blockId,
  spec,
  templates,
}: {
  blockId: Attributes;
  spec: (rendered: Rendered) => DOMOutputSpec;
  templates: Templates;
}) {
  return [
    Node.create({
      addAttributes: () => ({
        ...blockId,
        increment: { default: true, rendered: false },
        marker: { default: "-", rendered: false },
        ordered: { default: false, rendered: false },
        spread: { default: false, rendered: false },
        start: { default: 1, rendered: false },
      }),
      addInputRules() {
        return [
          listInputRule(
            this.type,
            /^([-*+])\s\[([ xX])\]\s$/,
            (match) => ({
              marker: match[1] as BulletMarker,
              ordered: false,
            }),
            (match) => match[2] !== " "
          ),
          listInputRule(
            this.type,
            /^(\d+)([.)])\s\[([ xX])\]\s$/,
            (match) => ({
              marker: match[2] as OrderedMarker,
              ordered: true,
              start: Number(match[1]),
            }),
            (match) => match[3] !== " "
          ),
          listInputRule(this.type, /^([-*+])\s$/, (match) => ({
            marker: match[1] as BulletMarker,
            ordered: false,
          })),
          listInputRule(this.type, /^(\d+)([.)])\s$/, (match) => ({
            marker: match[2] as OrderedMarker,
            ordered: true,
            start: Number(match[1]),
          })),
        ];
      },
      content: "listItem+",
      defining: true,
      group: "block",
      name: "list",
      renderHTML: ({ node }) =>
        spec(templates.list(node.attrs.ordered ? "ol" : "ul")),
    }),
    Node.create({
      addAttributes: () => ({
        checked: { default: null, keepOnSplit: false, rendered: false },
        gap: { default: false, rendered: false },
        spread: { default: false, rendered: false },
      }),
      addInputRules() {
        return [
          new InputRule({
            find: /^\[([ xX])\]\s$/,
            handler: ({ state, range, match }) => {
              const $from = state.doc.resolve(range.from);
              if ($from.parent.type.name !== "paragraph") {
                return null;
              }
              const item = $from.node($from.depth - 1);
              if (item.type.name !== "listItem") {
                return null;
              }
              const { tr } = state;
              tr.delete(range.from, range.to);
              tr.setNodeMarkup($from.before($from.depth - 1), null, {
                ...item.attrs,
                checked: match[1] !== " ",
              });
            },
          }),
        ];
      },
      addKeyboardShortcuts() {
        return {
          Backspace: ({ editor }) => {
            const { $from, empty } = editor.state.selection;
            if (!empty || $from.parentOffset !== 0) {
              return false;
            }
            const itemDepth = $from.depth - 1;
            const item = $from.node(itemDepth);
            if (item?.type.name !== "listItem") {
              return false;
            }
            if ($from.index(itemDepth) > 0) {
              return false;
            }
            return editor.commands.command(({ tr }) =>
              itemToParagraph(tr, $from)
            );
          },
          Enter: ({ editor }) => {
            const { $from } = editor.state.selection;
            const item = $from.node($from.depth - 1);
            const attrs =
              item?.type.name === "listItem" && item.attrs.checked !== null
                ? { checked: false }
                : {};
            return editor.commands.command((props) =>
              splitListItem(this.type as never, attrs as never)(
                props.state,
                props.dispatch
              )
            );
          },
          Tab: ({ editor }) =>
            editor.commands.command((props) =>
              sinkListItem(this.type as never)(props.state, props.dispatch)
            ),
          "Shift-Tab": ({ editor }) =>
            editor.commands.command((props) =>
              liftListItem(this.type as never)(props.state, props.dispatch)
            ),
        };
      },
      content: "paragraph block*",
      defining: true,
      name: "listItem",
      renderHTML: () => spec(templates.listItem()),
    }),
  ];
}

function listInputRule(
  list: NodeType,
  find: RegExp,
  attrs: (match: RegExpMatchArray) => Partial<ListAttrs> & { ordered: boolean },
  task?: (match: RegExpMatchArray) => boolean
) {
  return new InputRule({
    find,
    handler: ({ state, range, match }) => {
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
        list.create(
          attrs(match),
          state.schema.nodes.listItem.create(
            task ? { checked: task(match) } : null,
            state.schema.nodes.paragraph.create(null, content)
          )
        )
      );
      tr.setSelection(TextSelection.near(tr.doc.resolve(start + 3)));
    },
  });
}

function itemToParagraph(tr: Transaction, $from: ResolvedPos): boolean {
  const itemDepth = $from.depth - 1;
  if (itemDepth !== 2) {
    return false;
  }
  const item = $from.node(itemDepth);
  const list = $from.node(itemDepth - 1);
  const index = $from.index(itemDepth);
  const listStart = $from.before(itemDepth - 1);
  const head = list.content.cut(0, $from.before(itemDepth) - listStart - 1);
  const tail = list.content.cut($from.after(itemDepth) - listStart - 1);
  const nested =
    item.childCount > 1 ? item.content.cut($from.parent.nodeSize) : null;
  const before = head.size > 0 ? list.copy(head) : null;
  const after =
    tail.size > 0
      ? list.type.create(
          {
            ...list.attrs,
            id: null,
            start: list.attrs.start + index + 1,
          },
          tail
        )
      : null;
  const paragraph = tr.doc.type.schema.nodes.paragraph.create(
    null,
    $from.parent.content
  );
  const start = listStart;
  const nodes: PMNode[] = [];
  if (before) {
    nodes.push(before);
  }
  nodes.push(paragraph);
  if (nested) {
    nested.forEach((node) => {
      nodes.push(node);
    });
  }
  if (after) {
    nodes.push(after);
  }
  tr.replaceWith(start, $from.after(itemDepth - 1), nodes);
  tr.setSelection(
    TextSelection.create(tr.doc, start + (before?.nodeSize ?? 0) + 1)
  );
  return true;
}
