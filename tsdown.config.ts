import { defineConfig, type UserConfig } from "tsdown";

const shared = {
  banner: '"use client";\n"use no memo";',
  fixedExtension: false,
  format: ["esm"] as "esm"[],
  inputOptions: {
    onwarn(warning, warn) {
      if (warning.code === "MODULE_LEVEL_DIRECTIVE") {
        return;
      }
      warn(warning);
    },
  },
  platform: "browser" as const,
} satisfies UserConfig;

export default defineConfig([
  {
    clean: true,
    dts: true,
    entry: {
      astro: "src/astro.ts",
      cli: "src/cli.ts",
      next: "src/next.ts",
      nuxt: "src/nuxt.ts",
      remark: "src/remark.ts",
      svelte: "src/svelte.ts",
      vite: "src/vite.ts",
    },
    fixedExtension: false,
    format: ["esm"],
    platform: "node",
  },
  {
    ...shared,
    dts: true,
    entry: { index: "src/client/index.tsx" },
    external: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      /^\.\/mount$/,
    ],
    outputOptions: { entryFileNames: "[name].js" },
  },
  {
    ...shared,
    clean: false,
    dts: false,
    entry: { mount: "src/client/mount.tsx" },
    noExternal: [/.+/],
    outputOptions: { entryFileNames: "[name].js" },
  },
]);
