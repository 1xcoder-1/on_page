import {
  isUnifiedProcessor,
  type MarkdownProcessor,
  unified,
} from "@astrojs/markdown-remark";
import { describe, expect, it } from "vitest";
import { mergeProcessor } from "../src/astro";

const fake = () => undefined;

const custom = {
  createRenderer: () => Promise.reject(new Error("Not rendered here.")),
  name: "custom",
  options: {},
} as unknown as MarkdownProcessor;

describe("astro processor", () => {
  it("keeps the plugins a project already gave unified()", () => {
    const merged = mergeProcessor({
      gfm: false,
      remarkPlugins: [fake],
    });
    expect(isUnifiedProcessor(merged)).toBe(true);
    expect(merged.options.gfm).toBe(false);
    expect(merged.options.remarkPlugins).toHaveLength(2);
    expect(merged.options.remarkPlugins[0]).toBe(fake);
  });

  it("takes the plugins from an existing unified() processor", () => {
    const merged = mergeProcessor({
      processor: unified({ remarkPlugins: [fake], smartypants: false }),
    });
    expect(isUnifiedProcessor(merged)).toBe(true);
    expect(merged.options.smartypants).toBe(false);
    expect(merged.options.remarkPlugins).toHaveLength(2);
    expect(merged.options.remarkPlugins[0]).toBe(fake);
  });

  it("adds onpage to the default processor", () => {
    expect(mergeProcessor({}).options.remarkPlugins).toHaveLength(1);
  });

  it("refuses a processor it cannot extend", () => {
    expect(() => mergeProcessor({ processor: custom })).toThrow(
      /can only extend a `markdown.processor` built with `unified\(\)`/
    );
  });
});
