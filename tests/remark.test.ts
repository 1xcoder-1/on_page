import path from "node:path";
import type { Root } from "mdast";
import { describe, expect, it } from "vitest";
import remarkOnpage from "../src/remark";
import { parseMdx } from "../src/shared/markdown";

function runRemark(source: string, filePath: string): Root {
  const tree = parseMdx(source);
  const transform = remarkOnpage();
  transform(tree, { path: filePath, value: source } as never);
  return tree;
}

describe("remarkOnpage", () => {
  it("wraps top-level .mdx blocks and appends data-onpage-samples", () => {
    const source = "---\ntitle: Hi\n---\n\n# Heading\n\nParagraph.\n";
    const tree = runRemark(source, path.join(process.cwd(), "content.mdx"));
    expect(tree.children).toHaveLength(4);
    expect(tree.children[0]?.type).toBe("yaml");
    expect(tree.children[1]?.type).toBe("mdxJsxFlowElement");
    expect(tree.children[2]?.type).toBe("mdxJsxFlowElement");
    const samples = tree.children[3];
    expect(samples?.type).toBe("mdxJsxFlowElement");
  });

  it("skips plain .md files", () => {
    const source = "# Heading\n\nParagraph.\n";
    const tree = runRemark(source, path.join(process.cwd(), "readme.md"));
    expect(tree.children.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
    ]);
  });
});
