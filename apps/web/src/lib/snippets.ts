export const NEXT_CONFIG = `import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { withOnpage } from "@onppage/onpage/next";

const nextConfig: NextConfig = {};

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      ...(process.env.NODE_ENV === "development" ? ["@onppage/onpage/remark"] : []),
    ],
  },
});

export default withOnpage(withMDX(nextConfig));`;
export const OPTIONS = `import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { withOnpage } from "@onppage/onpage/next";

const nextConfig: NextConfig = {};

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      ...(process.env.NODE_ENV === "development" ? ["@onppage/onpage/remark"] : []),
    ],
  },
});

export default withOnpage(withMDX(nextConfig), {
  snippets: [{ name: "Demo", source: "<Demo />" }],
  marks: [{ name: "Serif", tag: "em", className: "font-serif" }],
  smartypants: { dashes: false },
});`;
export const LAYOUT = `import type { ReactNode } from "react";
import { Onpage } from "@onppage/onpage";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === "development" && <Onpage />}
      </body>
    </html>
  );
}`;
export const ASTRO_CONFIG = `import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import onpage from "@onppage/onpage/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [onpage(), mdx(), react()],
});`;
export const ASTRO_LAYOUT = `---
import { Onpage } from "@onppage/onpage";
---

<html lang="en">
  <body>
    <slot />
    {import.meta.env.DEV && <Onpage client:only="react" />}
  </body>
</html>`;
export const REACT_CONFIG = `import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react";
import remarkOnpage from "@onppage/onpage/remark";
import onpage from "@onppage/onpage/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  plugins: [
    onpage(),
    {
      enforce: "pre",
      ...mdx({
        remarkPlugins: command === "serve" ? [remarkOnpage] : [],
      }),
    },
    react(),
  ],
}));`;
export const REACT_APP = `import { Onpage } from "@onppage/onpage";
import Content from "./content.mdx";

export function App() {
  return (
    <>
      <Content />
      {import.meta.env.DEV && <Onpage />}
    </>
  );
}`;
