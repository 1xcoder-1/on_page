import { getSchema } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { createExtensions } from "../src/client/editor";
import { parseRun } from "../src/client/parse-run";
import {
  serializeBlock,
  serializeRun,
  writtenBlocks,
} from "../src/client/serialize-run";
import type { Templates } from "../src/client/templates";
import { readFrontmatter, writeFrontmatter } from "../src/shared/frontmatter";
import { blockType, detectStyle, parseMdx } from "../src/shared/markdown";

const schema = getSchema(
  createExtensions({
    config: { marks: [], smartypants: false, snippets: [] },
    slash: { onChange: () => undefined, onKeyDown: () => false },
    spacers: true,
    templates: {} as Templates,
  })
);

const styleOf = (source: string) => ({
  ...detectStyle(source),
  smartypants: false as const,
});

const typeOf = (source: string) => {
  const [node] = parseMdx(source).children;
  return node ? blockType(node) : null;
};

const roundtrip = (source: string) => {
  const { doc, originals } = parseRun(source, schema);
  expect(serializeRun(doc, originals, styleOf(source))).toBe(source);
};

const built = (block: object): PMNode => {
  const doc = schema.nodeFromJSON({ content: [block], type: "doc" });
  return doc.firstChild as PMNode;
};

const text = (value: string) => ({
  content: [{ text: value, type: "text" }],
  type: "paragraph",
});

describe("blockquotes", () => {
  it("classifies quotes as editable", () => {
    expect(typeOf("> a quote")).toBe("blockquote");
  });

  it.each(["> one\n\n> two", "> **bold** and `code`", "> - a\n> - b"])(
    "keeps %j byte for byte",
    (source) => roundtrip(source)
  );

  it("serializes an edited quote", () => {
    const quote = built({ content: [text("New.")], type: "blockquote" });
    expect(serializeBlock(quote, styleOf(""))).toBe("> New.");
  });
});

describe("nested lists", () => {
  it("classifies nested lists as editable", () => {
    expect(typeOf("- one\n  - two\n- three")).toBe("list");
    expect(typeOf("1. one\n   1. two\n2. three")).toBe("list");
  });

  it.each([
    "- one\n  - two\n- three",
    "- one\n  - two\n    - three",
    "1. one\n   1. two\n2. three",
    "- a\n  1. b\n  * c",
  ])("keeps %j byte for byte", (source) => roundtrip(source));

  it("serializes an edited nested list", () => {
    const list = built({
      content: [
        {
          content: [
            text("one"),
            {
              content: [{ content: [text("two")], type: "listItem" }],
              type: "list",
            },
          ],
          type: "listItem",
        },
      ],
      type: "list",
    });
    expect(serializeBlock(list, styleOf(""))).toBe("- one\n  - two");
  });
});

describe("task lists", () => {
  it("classifies task lists as editable", () => {
    expect(typeOf("- [ ] task\n- [x] done")).toBe("list");
  });

  it.each(["- [ ] one\n- [x] two", "1. [ ] one\n2. [x] two"])(
    "keeps %j byte for byte",
    (source) => roundtrip(source)
  );

  it("serializes a toggled checkbox", () => {
    const unchecked = built({
      attrs: { ordered: false },
      content: [
        {
          attrs: { checked: false },
          content: [text("one")],
          type: "listItem",
        },
      ],
      type: "list",
    });
    const checked = built({
      attrs: { ordered: false },
      content: [
        { attrs: { checked: true }, content: [text("one")], type: "listItem" },
      ],
      type: "list",
    });
    expect(serializeBlock(unchecked, styleOf(""))).toBe("- [ ] one");
    expect(serializeBlock(checked, styleOf(""))).toBe("- [x] one");
  });
});

describe("tables", () => {
  it("classifies tables as editable", () => {
    expect(typeOf("| a | b |\n| - | - |\n| c | d |")).toBe("table");
  });

  it("keeps a table byte for byte", () => {
    roundtrip("| a | b |\n| - | - |\n| c | d |");
  });

  it("keeps column alignment byte for byte", () => {
    roundtrip("| a | b |\n|:--|--:|\n| c | d |");
  });

  it("writes alignment for an edited table", () => {
    const table = built({
      content: [
        {
          content: [
            {
              attrs: { align: "left" },
              content: [text("a")],
              type: "tableHeader",
            },
            {
              attrs: { align: "right" },
              content: [text("b")],
              type: "tableHeader",
            },
          ],
          type: "tableRow",
        },
        {
          content: [
            {
              attrs: { align: "left" },
              content: [text("c")],
              type: "tableCell",
            },
            {
              attrs: { align: "right" },
              content: [text("d")],
              type: "tableCell",
            },
          ],
          type: "tableRow",
        },
      ],
      type: "table",
    });
    expect(serializeBlock(table, styleOf(""))).toBe(
      "| a  |  b |\n| :- | -: |\n| c  |  d |"
    );
  });

  it("serializes an edited cell padded", () => {
    const table = built({
      content: [
        {
          content: [
            { content: [text("first")], type: "tableHeader" },
            { content: [text("b")], type: "tableHeader" },
          ],
          type: "tableRow",
        },
        {
          content: [
            { content: [text("c")], type: "tableCell" },
            { content: [text("d")], type: "tableCell" },
          ],
          type: "tableRow",
        },
      ],
      type: "table",
    });
    expect(serializeBlock(table, styleOf(""))).toBe(
      "| first | b |\n| ----- | - |\n| c     | d |"
    );
  });

  it("escapes a pipe in a cell", () => {
    const table = built({
      content: [
        {
          content: [{ content: [text("a|b")], type: "tableHeader" }],
          type: "tableRow",
        },
        {
          content: [{ content: [text("c")], type: "tableCell" }],
          type: "tableRow",
        },
      ],
      type: "table",
    });
    expect(serializeBlock(table, styleOf(""))).toBe(
      "| a\\|b |\n| ---- |\n| c    |"
    );
  });
});

describe("strikethrough and autolinks", () => {
  it("serializes an edited strike", () => {
    const paragraph = schema.nodeFromJSON({
      content: [
        {
          content: [
            {
              marks: [{ type: "strike" }],
              text: "gone",
              type: "text",
            },
          ],
          type: "paragraph",
        },
      ],
      type: "doc",
    }).firstChild as PMNode;
    expect(serializeBlock(paragraph, styleOf(""))).toBe("~~gone~~");
  });

  it("keeps a link byte for byte", () => {
    roundtrip("go to [example](https://example.com) today");
  });
});

describe("images", () => {
  it("classifies a lone image as editable media", () => {
    expect(typeOf("![A cat](/cat.png)")).toBe("media");
    expect(typeOf("text ![A cat](/cat.png)")).toBe("paragraph");
  });

  it.each([
    "![A cat](/cat.png)",
    "text ![A cat](/cat.png) more",
    '![A cat](/cat.png "A title")',
    "[![A cat](/cat.png)](https://example.com)",
    "![A cat](/cat.png)\n\n![A dog](/dog.png)",
  ])("keeps %j byte for byte", (source) => roundtrip(source));

  it("serializes an inserted image", () => {
    const paragraph = built({
      content: [
        {
          attrs: {
            alt: "A cat",
            src: "/uploads/cat-1a2b3c4d5e.png",
            title: null,
          },
          type: "image",
        },
      ],
      type: "paragraph",
    });
    expect(serializeBlock(paragraph, styleOf(""))).toBe(
      "![A cat](/uploads/cat-1a2b3c4d5e.png)"
    );
  });

  it("drops an upload placeholder from the saved source", () => {
    const paragraph = built({
      content: [
        { text: "Text. ", type: "text" },
        { attrs: { id: "u1" }, type: "imageUpload" },
      ],
      type: "paragraph",
    });
    expect(serializeBlock(paragraph, styleOf(""))).toBe("Text.");
  });

  it("never saves a block that holds only a placeholder", () => {
    const doc = schema.nodeFromJSON({
      content: [
        {
          content: [{ attrs: { id: "u1" }, type: "imageUpload" }],
          type: "paragraph",
        },
      ],
      type: "doc",
    });
    expect(writtenBlocks(doc)).toEqual([]);
  });
});

describe("frontmatter", () => {
  it("reads top-level scalars", () => {
    const fm = readFrontmatter(
      "---\ntitle: Hello\ndate: 2024-01-01\n---\n\n# Hi"
    );
    expect(fm?.values).toEqual({ date: "2024-01-01", title: "Hello" });
    expect(fm?.end).toBe(37);
  });

  it("matches nothing when there is no frontmatter", () => {
    expect(readFrontmatter("# Hi\n")).toBeNull();
    expect(readFrontmatter("---\nnope")).toBeNull();
  });

  it("writes an edited key in place", () => {
    const source = "---\ntitle: Hello\ndate: 2024-01-01\n---";
    const updated = writeFrontmatter(
      { text: source },
      { date: "2024-02-02", title: "Bye" }
    );
    expect(updated).toBe("---\ntitle: Bye\ndate: 2024-02-02\n---");
  });

  it("appends a new key and keeps unknown lines", () => {
    const source = "---\ntitle: Hello\ntags:\n  - one\n---";
    const updated = writeFrontmatter(
      { text: source },
      { draft: "yes", title: "Hello" }
    );
    expect(updated).toBe(
      '---\ntitle: Hello\ntags:\n  - one\ndraft: "yes"\n---'
    );
  });

  it("quotes values that need it", () => {
    const source = "---\ntitle: Hello\n---";
    const updated = writeFrontmatter({ text: source }, { title: "A: B" });
    expect(updated).toBe('---\ntitle: "A: B"\n---');
  });

  it("removes a key and its nested lines", () => {
    const source =
      "---\ntitle: Hello\ntags:\n  - one\n  - two\ndate: 2024-01-01\n---";
    const updated = writeFrontmatter(
      { text: source },
      { date: "2024-01-01", title: "Hello" },
      ["tags"]
    );
    expect(updated).toBe("---\ntitle: Hello\ndate: 2024-01-01\n---");
  });

  it("leaves untouched keys byte for byte", () => {
    const source =
      '---\ndescription: |\n  first line\n  second line\ntitle: "Say \\"hi\\""\n---';
    const values = readFrontmatter(source)?.values ?? {};
    expect(values.title).toBe('Say "hi"');
    expect(
      writeFrontmatter({ text: source }, { ...values, title: "Bye" })
    ).toBe("---\ndescription: |\n  first line\n  second line\ntitle: Bye\n---");
    expect(writeFrontmatter({ text: source }, values)).toBe(source);
  });

  it("adds keys named like object prototype members", () => {
    const updated = writeFrontmatter(
      { text: "---\ntitle: Hi\n---" },
      { title: "Hi", constructor: "x" }
    );
    expect(updated).toBe("---\ntitle: Hi\nconstructor: x\n---");
  });

  it("creates frontmatter when there is none", () => {
    const updated = writeFrontmatter(
      { text: "" },
      { title: "Hello", date: "2024-01-01" }
    );
    expect(updated).toBe("---\ntitle: Hello\ndate: 2024-01-01\n---");
  });
});
