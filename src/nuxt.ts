import type { OnpageOptions } from "./shared/config";
import { type VitePlugin, onpage as viteOnpage } from "./vite";

export type { OnpageOptions } from "./shared/config";

export function nuxtOnpage(options: OnpageOptions = {}): VitePlugin {
  return {
    ...viteOnpage(options),
    name: "onpage:nuxt",
  };
}

export default nuxtOnpage;
