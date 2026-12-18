import {
  ASTRO_CONFIG,
  ASTRO_LAYOUT,
  LAYOUT,
  NEXT_CONFIG,
  OPTIONS,
  REACT_APP,
  REACT_CONFIG,
} from "./snippets";

export const AGENT_PROMPT_INTRO =
  "Set up onpage, an inline MDX editor for Next.js, in this project.";

export const AGENT_PROMPT_STEPS = [
  "Install `onpage` as a dev dependency with the package manager this project uses.",
  'In the Next.js config, add `"@onppage/onpage/remark"` as the last remark plugin of the `@next/mdx` setup, only when `process.env.NODE_ENV === "development"`, and wrap the exported config with `withOnpage` from `@onppage/onpage/next`: `export default withOnpage(withMDX(nextConfig))`.',
  'In the root layout, render `<Onpage />` from `onpage` in development only: `{process.env.NODE_ENV === "development" && <Onpage />}`.',
  "If the site uses `remark-smartypants`, pass the same settings as `smartypants` in the second argument of `withOnpage`.",
];

export const AGENT_PROMPT_OUTRO =
  "Onpage edits the MDX files that `@next/mdx` turns into pages. If this project does not use it, say so instead of adding it. Change nothing else, and finish by telling me to run the dev server and press Alt+E on a page with MDX content.";

export const AGENT_PROMPT = [
  AGENT_PROMPT_INTRO,
  "",
  ...AGENT_PROMPT_STEPS.map((step, index) => `${index + 1}. ${step}`),
  "",
  AGENT_PROMPT_OUTRO,
].join("\n");

const SETUP_LEAD =
  "Add `@onppage/onpage/remark` after your other remark plugins, then wrap your Next.js config with `withOnpage`.";

const LAYOUT_LEAD =
  "Then add the `<Onpage />` component to your root layout. Onpage only runs in development, so nothing changes in production.";

const OPTIONS_LEAD =
  "To change how it works, pass options as the second argument to `withOnpage`.";

const ASTRO_LEAD =
  "Add the integration before `@astrojs/mdx` and `@astrojs/react`. It adds `@onppage/onpage/remark` and starts the local server while `astro dev` runs.";

const ASTRO_LAYOUT_LEAD =
  "Then render `<Onpage />` in your layout as a React island.";

const VITE_LEAD =
  "Add `@onppage/onpage/vite` to a Vite app and give your MDX plugin `@onppage/onpage/remark` in development. It starts the local server while `vite dev` runs. React 19 or later.";

const VITE_APP_LEAD =
  "Then render `<Onpage />` once, anywhere in the app, in development. Other Vite frameworks can use `@onppage/onpage/vite` as a plugin and add `@onppage/onpage/remark` themselves.";

export const SETUP = [
  {
    code: NEXT_CONFIG,
    group: "Next.js",
    lang: "ts",
    lead: SETUP_LEAD,
    title: "next.config.ts",
  },
  {
    code: LAYOUT,
    group: "Next.js",
    lang: "tsx",
    lead: LAYOUT_LEAD,
    title: "app/layout.tsx",
  },
  {
    code: OPTIONS,
    group: "Next.js",
    lang: "ts",
    lead: OPTIONS_LEAD,
    title: "next.config.ts",
  },
  {
    code: ASTRO_CONFIG,
    group: "Astro",
    lang: "js",
    lead: ASTRO_LEAD,
    title: "astro.config.mjs",
  },
  {
    code: ASTRO_LAYOUT,
    group: "Astro",
    lang: "astro",
    lead: ASTRO_LAYOUT_LEAD,
    title: "src/layouts/Layout.astro",
  },
  {
    code: REACT_CONFIG,
    group: "Vite",
    lang: "ts",
    lead: VITE_LEAD,
    title: "vite.config.ts",
  },
  {
    code: REACT_APP,
    group: "Vite",
    lang: "tsx",
    lead: VITE_APP_LEAD,
    title: "src/App.tsx",
  },
] as const;
