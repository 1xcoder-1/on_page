import path from "node:path";
import { withInterfere } from "@interfere/next/config";
import createMDX from "@next/mdx";
import pierreDarkVibrant from "@pierre/theme/pierre-dark-vibrant";
import pierreLightVibrant from "@pierre/theme/pierre-light-vibrant";
import type { NextConfig } from "next";
import { withOnpage } from "@onppage/onpage/next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: { position: "bottom-right" },
  images: {
    remotePatterns: [
      new URL("https://oiszjiwtfc65cwa2.public.blob.vercel-storage.com/**"),
      new URL("https://www.madebyhex.com/images/**"),
    ],
  },
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  reactCompiler: true,
  turbopack: {
    root: path.resolve(import.meta.dirname, "../.."),
  },
};

const withMDX = createMDX({
  options: {
    rehypePlugins: [
      [
        "rehype-pretty-code",
        {
          defaultLang: { block: "plaintext" },
          grid: false,
          keepBackground: false,
          theme: { dark: pierreDarkVibrant, light: pierreLightVibrant },
        },
      ],
    ],
    remarkPlugins: [
      ["remark-smartypants", { dashes: false }],
      "remark-gfm",
      "@onppage/onpage/remark",
    ],
  },
});

export default withInterfere(
  withOnpage(withMDX(nextConfig), {
    smartypants: { dashes: false },
  })
);
