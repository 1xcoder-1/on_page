# Nextra Recipe

1. Wrap `next.config.mjs` with `withOnpage` and add `@onppage/onpage/remark` to `mdxOptions.remarkPlugins`:

```js
import nextra from "nextra";
import { withOnpage } from "@onppage/onpage/next";
import remarkOnpage from "@onppage/onpage/remark";

const withNextra = nextra({
  mdxOptions: {
    remarkPlugins: process.env.NODE_ENV === "development" ? [remarkOnpage] : [],
  },
});

export default withOnpage(withNextra({}));
```

2. Mount `<Onpage />` in `app/layout.tsx` during development:

```tsx
import { Onpage } from "@onppage/onpage";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === "development" && <Onpage />}
      </body>
    </html>
  );
}
```
