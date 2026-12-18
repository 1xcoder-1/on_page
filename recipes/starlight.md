# Starlight Recipe

Add `onpage/astro` to `astro.config.mjs`:

```js
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import onpage from "onpage/astro";

export default defineConfig({
  integrations: [starlight({ title: "Docs" }), onpage()],
});
```

`onpage/astro` registers `onpage/remark` and injects the dev toolbar automatically.
