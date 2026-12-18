# Starlight Recipe

Add `@onppage/onpage/astro` to `astro.config.mjs`:

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import onpage from "@onppage/onpage/astro";

export default defineConfig({
  integrations: [starlight({ title: "Docs" }), onpage()],
});
```

`@onppage/onpage/astro` registers `@onppage/onpage/remark` and injects the dev toolbar automatically.
