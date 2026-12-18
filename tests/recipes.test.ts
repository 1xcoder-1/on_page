import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectFramework, initProject } from "../src/cli";
import { withOnpage } from "../src/next";
import remarkOnpage from "../src/remark";

describe("onpage init CLI", () => {
  it("detects and patches Next, Astro, Vite, Fumadocs, Content Collections, and Velite", () => {
    const cases = [
      {
        expected: "next",
        file: "next.config.mjs",
        needle: "withOnpage",
        raw: "export default {};\n",
      },
      {
        expected: "astro",
        file: "astro.config.mjs",
        needle: "@onppage/onpage/astro",
        raw: "export default { integrations: [] };\n",
      },
      {
        expected: "vite",
        file: "vite.config.ts",
        needle: "@onppage/onpage/vite",
        raw: "export default { plugins: [] };\n",
      },
      {
        expected: "fumadocs",
        file: "source.config.ts",
        needle: "@onppage/onpage/remark",
        raw: "export default { mdxOptions: { remarkPlugins: [] } };\n",
      },
      {
        expected: "content-collections",
        file: "content-collections.ts",
        needle: "@onppage/onpage/remark",
        raw: "export default { remarkPlugins: [] };\n",
      },
      {
        expected: "velite",
        file: "velite.config.ts",
        needle: "@onppage/onpage/remark",
        raw: "export default { markdown: { remarkPlugins: [] } };\n",
      },
    ] as const;

    for (const item of cases) {
      const dir = mkdtempSync(path.join(os.tmpdir(), "onpage-cli-"));
      try {
        mkdirSync(dir, { recursive: true });
        writeFileSync(path.join(dir, item.file), item.raw);
        expect(detectFramework(dir)).toBe(item.expected);
        const result = initProject(dir);
        expect(result.framework).toBe(item.expected);
        expect(readFileSync(path.join(dir, item.file), "utf8")).toContain(
          item.needle
        );
      } finally {
        rmSync(dir, { force: true, recursive: true });
      }
    }
  });
});

describe("framework recipes", () => {
  it("documents Nextra, Fumadocs, and Starlight", () => {
    const root = path.resolve(import.meta.dirname, "..");
    for (const name of ["nextra.md", "fumadocs.md", "starlight.md"]) {
      expect(existsSync(path.join(root, "recipes", name))).toBe(true);
    }
  });

  it("exports remarkOnpage and withOnpage cleanly", () => {
    expect(remarkOnpage).toBeTypeOf("function");
    expect(withOnpage).toBeTypeOf("function");
  });
});
