# Fumadocs Recipe

1. Add `@onppage/onpage/remark` to `source.config.ts`:

```ts
import { defineConfig } from "fumadocs-mdx/config";
import remarkOnpage from "@onppage/onpage/remark";

export default defineConfig({
  mdxOptions: {
    remarkPlugins: process.env.NODE_ENV === "development" ? [remarkOnpage] : [],
  },
});
```

2. Wrap `next.config.mjs` with `withOnpage`:

```js
import { createMDX } from "fumadocs-mdx/next";
import { withOnpage } from "@onppage/onpage/next";

const withMDX = createMDX();

export default withOnpage(withMDX({}));
```

3. Mount `<Onpage />` in `app/layout.tsx` during development.
