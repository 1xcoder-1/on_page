# onpage

An easy way to edit MDX directly on your page.

```sh
npm install -D @onppage/onpage
```

Add `@onppage/onpage/remark` after your other remark plugins and wrap your config.

```ts
// next.config.ts
import { withOnpage } from "@onppage/onpage/next";

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      ...(process.env.NODE_ENV === "development" ? ["@onppage/onpage/remark"] : []),
    ],
  },
});

export default withOnpage(withMDX(nextConfig));
```

Then render it in your root layout.

<!-- biome-ignore format: the snippet is a fragment of a layout, not a whole module -->
```tsx
// app/layout.tsx
import { Onpage } from "@onppage/onpage";

{process.env.NODE_ENV === "development" && <Onpage />}
```

Press Alt+E, click into any markdown on the page and edit it. The change is saved to the `.mdx` file.

Onpage edits headings, paragraphs, lists, quotes, tables, task lists, code, images and front matter. Paste or drop an image and it is saved to `public/uploads`. Point it somewhere else with the `uploads` option:

```ts
export default withOnpage(withMDX(nextConfig), {
  uploads: { folder: "public/images", url: "/images" },
});
```

`folder` is where the image is written and `next dev` serves it at `url`, `/uploads` by default, so the folder can sit outside `public`, like `../assets/uploads`. Astro and other Vite dev servers get no such rewrite: there the folder has to be inside `public` for the URL to resolve.

Onpage only runs in development. The Next.js setup requires Next.js 15 and React 19 or later.

## Astro

Add the integration to `astro.config.mjs` and render the component in your layout.

```js
// astro.config.mjs
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import onpage from "@onppage/onpage/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [onpage(), mdx(), react()],
});
```

<!-- biome-ignore format: the snippet is a fragment of a layout, not a whole module -->
```astro
---
import { Onpage } from "@onppage/onpage";
---

{import.meta.env.DEV && <Onpage client:only="react" />}
```

The integration adds `@onppage/onpage/remark` to your Markdown pipeline. Other Vite frameworks can use `@onppage/onpage/vite` as a plugin and add `@onppage/onpage/remark` themselves.

## Other MDX pipelines

Any Next.js MDX pipeline that accepts remark plugins works with `withOnpage` in `next.config.ts` and `@onppage/onpage/remark` in its MDX config:

- **Fumadocs (`fumadocs-mdx`)**: Add `remarkOnpage` to `mdxOptions.remarkPlugins` in `source.config.ts` when `process.env.NODE_ENV === "development"`.
- **Content Collections (`@content-collections/mdx`)**: Pass `remarkPlugins: [remarkOnpage]` to `compileMDX` in `content-collections.ts` in development.
- **Velite**: Add `remarkOnpage` to `mdx.remarkPlugins` in `velite.config.ts` in development.
- **`next-mdx-remote`**: Pass `mdxOptions: { remarkPlugins: [remarkOnpage] }` alongside `vfile` with `path` set to the `.mdx` file path.

## License

MIT
