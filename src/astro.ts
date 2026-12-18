import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  isUnifiedProcessor,
  type MarkdownProcessor,
  type RemarkPlugins,
  type UnifiedProcessorOptions,
  type UnifiedResolvedOptions,
  unified,
} from "@astrojs/markdown-remark";
import remarkOnpage from "./remark";
import { sidecarAddress } from "./server/server";
import { type OnpageOptions, onpage as vite } from "./vite";

export type { OnpageOptions } from "./vite";

interface MarkdownConfig extends UnifiedProcessorOptions {
  processor?: MarkdownProcessor;
}

interface Integration {
  hooks: {
    "astro:config:setup": (options: {
      command: string;
      config: {
        markdown: MarkdownConfig;
        root: URL;
      };
      injectScript: (stage: "head-inline", content: string) => void;
      updateConfig: (config: {
        markdown:
          | { processor?: MarkdownProcessor }
          | { remarkPlugins: RemarkPlugins };
        vite: { plugins: unknown[] };
      }) => void;
    }) => void;
  };
  name: string;
}

function astroMajor(root: string): number {
  try {
    const require = createRequire(path.join(root, "package.json"));
    const pkg = require("astro/package.json") as { version?: string };
    return Number.parseInt(pkg.version ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

/**
 * Add `@onppage/onpage/remark` to the project's processor, keeping every plugin it was
 * given. From Astro 7 the processor owns the remark pipeline, so the top-level
 * `remarkPlugins` are already inside its options.
 */
export function mergeProcessor(
  markdown: MarkdownConfig
): MarkdownProcessor<UnifiedResolvedOptions> {
  const { processor, ...shared } = markdown;
  if (!processor) {
    return unified({
      ...shared,
      remarkPlugins: [...(shared.remarkPlugins ?? []), remarkOnpage],
    });
  }
  if (!isUnifiedProcessor(processor)) {
    throw new Error(
      "@onppage/onpage/astro can only extend a `markdown.processor` built with `unified()` from `@astrojs/markdown-remark`. Add `@onppage/onpage/remark` to that processor, or remove `markdown.processor`."
    );
  }
  return unified({
    ...processor.options,
    remarkPlugins: [...processor.options.remarkPlugins, remarkOnpage],
  });
}

export default function onpage(options: OnpageOptions = {}): Integration {
  return {
    hooks: {
      "astro:config:setup": ({
        command,
        config,
        injectScript,
        updateConfig,
      }) => {
        if (command !== "dev") {
          return;
        }
        const root = path.resolve(fileURLToPath(config.root));
        const { token, url } = sidecarAddress(root);
        updateConfig({
          markdown:
            astroMajor(root) >= 7
              ? { processor: mergeProcessor(config.markdown) }
              : {
                  remarkPlugins: [
                    ...(config.markdown.remarkPlugins ?? []),
                    remarkOnpage,
                  ],
                },
          vite: { plugins: [vite(options)] },
        });
        injectScript(
          "head-inline",
          `globalThis.__onpage=${JSON.stringify({ open: false, token, url })}`
        );
      },
    },
    name: "onpage",
  };
}
