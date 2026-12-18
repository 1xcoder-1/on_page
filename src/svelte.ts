import type { OnpageOptions } from "./shared/config";
import { type VitePlugin, onpage as viteOnpage } from "./vite";

export type { OnpageOptions } from "./shared/config";

export function sveltekitOnpage(options: OnpageOptions = {}): VitePlugin {
  return {
    ...viteOnpage(options),
    name: "onpage:sveltekit",
  };
}

export default sveltekitOnpage;
