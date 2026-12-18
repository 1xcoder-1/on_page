import type { Editor } from "@tiptap/core";
import type { Node as PMNode, ResolvedPos } from "@tiptap/pm/model";
import {
  NodeSelection,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import type { ClientConfig } from "../shared/config";
import { writeJsxProps } from "../shared/jsx";
import { LINE_BREAK } from "../shared/markdown";

export interface SlashState {
  query: string;
  range: { from: number; to: number };
  rect: () => DOMRect | null;
}

export interface SlashItem {
  apply: (editor: Editor) => void;
  hint?: string;
  id: string;
  insert?: (editor: Editor) => void;
  label: string;
}

export interface SlashMenu extends SlashState {
  active: number;
  items: SlashItem[];
}

export function slashItems(config: ClientConfig, query: string): SlashItem[] {
  const heading = (level: 1 | 2 | 3 | 4 | 5 | 6) => (editor: Editor) => {
    editor.chain().focus().setHeading({ level }).run();
  };
  const items: SlashItem[] = [
    { apply: () => undefined, id: "text", label: "Text" },
    { apply: heading(1), hint: "#", id: "h1", label: "Heading 1" },
    { apply: heading(2), hint: "##", id: "h2", label: "Heading 2" },
    { apply: heading(3), hint: "###", id: "h3", label: "Heading 3" },
    { apply: heading(4), hint: "####", id: "h4", label: "Heading 4" },
    { apply: heading(5), hint: "#####", id: "h5", label: "Heading 5" },
    { apply: heading(6), hint: "######", id: "h6", label: "Heading 6" },
    { apply: toList(false), hint: "-", id: "bullets", label: "Bulleted list" },
    { apply: toList(true), hint: "1.", id: "numbers", label: "Numbered list" },
    {
      apply: (editor) => editor.chain().focus().setCodeBlock().run(),
      hint: "```",
      id: "code",
      label: "Code block",
    },
    { apply: insertBlockquote, hint: ">", id: "quote", label: "Quote" },
    { apply: insertTaskList, hint: "- [ ]", id: "tasks", label: "Task list" },
    { apply: insertTable, id: "table", label: "Table" },
    { apply: insertDivider, hint: "---", id: "divider", label: "Divider" },
    {
      apply: insertSpacer,
      hint: LINE_BREAK,
      id: "spacer",
      insert: replaceWithSpacer,
      label: "Line break",
    },
    ...config.snippets.map((snippet) => ({
      apply: (editor: Editor) => {
        let source = snippet.source;
        if (snippet.props?.length) {
          const defaults: Record<string, boolean | string> = {};
          for (const prop of snippet.props) {
            if (prop.default !== undefined) {
              defaults[prop.name] =
                typeof prop.default === "boolean"
                  ? prop.default
                  : String(prop.default);
            }
          }
          source = writeJsxProps(source, defaults);
        }
        return insertBlock(editor, source);
      },
      hint:
        snippet.source.length > 24
          ? `${snippet.source.slice(0, 22)}…`
          : snippet.source,
      id: `snippet:${snippet.name}`,
      label: snippet.name,
    })),
  ];
  return items.filter((item) => item.label.toLowerCase().includes(query));
}

function toList(ordered: boolean) {
  return (editor: Editor) => {
    const { schema, selection, tr } = editor.state;
    const { $from } = selection;
    if ($from.parent.type.name !== "paragraph") {
      return;
    }
    const start = $from.before();
    tr.replaceWith(
      start,
      $from.after(),
      schema.nodes.list.create(
        ordered ? { marker: ".", ordered: true } : { ordered: false },
        schema.nodes.listItem.create(
          null,
          schema.nodes.paragraph.create(null, $from.parent.content)
        )
      )
    );
    tr.setSelection(
      TextSelection.create(tr.doc, start + 3 + $from.parentOffset)
    );
    editor.view.dispatch(tr);
    editor.view.focus();
  };
}

export function insertBlockquote(editor: Editor) {
  return insertNode(
    editor,
    editor.schema.nodes.blockquote.create(
      null,
      editor.schema.nodes.paragraph.create()
    )
  );
}

export function insertTaskList(editor: Editor) {
  const item = () =>
    editor.schema.nodes.listItem.create(
      { checked: false },
      editor.schema.nodes.paragraph.create()
    );
  return insertNode(
    editor,
    editor.schema.nodes.list.create(
      { marker: "-", ordered: false, spread: false },
      [item(), item()]
    )
  );
}

export function insertDivider(editor: Editor) {
  return insertNode(editor, editor.schema.nodes.horizontalRule.create());
}

export function insertTable(editor: Editor) {
  const cell = (header = false) =>
    (header
      ? editor.schema.nodes.tableHeader
      : editor.schema.nodes.tableCell
    ).create(null, editor.schema.nodes.paragraph.create());
  const row = (header = false) =>
    editor.schema.nodes.tableRow.create(null, [cell(header), cell(header)]);
  return insertNode(
    editor,
    editor.schema.nodes.table.create({ align: null }, [row(true), row()])
  );
}

function insertNode(editor: Editor, node: PMNode): boolean {
  const { $from } = editor.state.selection;
  const emptyParagraph =
    $from.depth === 1 &&
    $from.parent.type.name === "paragraph" &&
    $from.parent.content.size === 0;
  const tr = editor.state.tr;
  let at: number;
  if (emptyParagraph) {
    at = $from.before();
    tr.replaceWith($from.before(), $from.after(), node);
  } else {
    at = $from.after(1);
    tr.insert(at, node);
  }
  tr.setSelection(TextSelection.near(tr.doc.resolve(at + 1)));
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return true;
}

export function insertBlock(editor: Editor, raw: string) {
  const { $from } = editor.state.selection;
  const node = editor.schema.nodes.jsxBlock.create({ raw });
  const emptyParagraph =
    $from.depth === 1 &&
    $from.parent.type.name === "paragraph" &&
    $from.parent.content.size === 0;
  const tr = editor.state.tr;
  if (emptyParagraph) {
    tr.replaceWith($from.before(), $from.after(), node);
  } else {
    tr.insert($from.after(1), node);
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
}

export function insertSpacer(editor: Editor) {
  const { tr } = editor.state;
  spacerInPlace(tr, editor.state.selection.$from);
  editor.view.dispatch(tr);
}

export function replaceWithSpacer(editor: Editor) {
  const { tr } = editor.state;
  const { $from } = editor.state.selection;
  const before = $from.before();
  tr.replaceWith(before, $from.after(), editor.schema.nodes.spacer.create());
  tr.setSelection(NodeSelection.create(tr.doc, before));
  editor.view.dispatch(tr);
}

export function spacerInPlace(tr: Transaction, $from: ResolvedPos) {
  const { paragraph, spacer } = tr.doc.type.schema.nodes;
  const before = $from.before();
  tr.replaceWith(before, $from.after(), [spacer.create(), paragraph.create()]);
  tr.setSelection(TextSelection.near(tr.doc.resolve(before + 2)));
}

export function moveCurrentBlock(editor: Editor, direction: -1 | 1): boolean {
  const { selection } = editor.state;
  const { $from, $to } = selection;
  const nodeSelected = selection instanceof NodeSelection;
  const depth =
    $from.depth >= 2 && $from.node($from.depth - 1).type.name === "listItem"
      ? $from.depth - 1
      : 1;
  const level = nodeSelected ? $from.depth : depth - 1;
  if (
    (!nodeSelected && ($from.depth < depth || !$from.sameParent($to))) ||
    (nodeSelected && level !== 0)
  ) {
    return false;
  }
  const parent = $from.node(level);
  const index = $from.index(level);
  const neighbour = parent.maybeChild(index + direction);
  if (!neighbour) {
    return true;
  }
  const node = parent.child(index);
  const start = nodeSelected ? $from.pos : $from.before(depth);
  const end = start + node.nodeSize;
  const { tr } = editor.state;
  let moved: number;
  if (direction < 0) {
    moved = start - neighbour.nodeSize;
    tr.delete(start, end).insert(moved, node);
  } else {
    moved = start + neighbour.nodeSize;
    tr.insert(end + neighbour.nodeSize, node).delete(start, end);
  }
  tr.setSelection(
    nodeSelected
      ? NodeSelection.create(tr.doc, moved)
      : TextSelection.create(
          tr.doc,
          moved + ($from.pos - start),
          moved + ($to.pos - start)
        )
  );
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}
