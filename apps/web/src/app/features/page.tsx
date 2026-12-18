import type { Metadata } from "next";
import Link from "next/link";
import { Shortcuts } from "@/components/shortcuts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  alternates: { canonical: "/features" },
  description:
    "What Onpage edits, where it runs, and every option it supports.",
  openGraph: {
    title: "Features — Onpage",
    url: "/features",
  },
  title: "Features — Onpage",
};

const OPTIONS = [
  {
    name: "smartypants",
    summary:
      "Keep the same quotes, dashes and ellipses as your remark-smartypants setup, so text looks the same after editing.",
  },
  {
    name: "snippets",
    summary:
      "Add your own components to the / and + menus and show them on the page as video, image or code.",
  },
  {
    name: "marks",
    summary:
      "Add your own formatting buttons to the menu that appears when you select text.",
  },
  {
    name: "uploads",
    summary:
      "Choose where pasted, dropped or picked images are saved and served. The same image is saved once, and only real image files are accepted.",
  },
  {
    name: "shortcut",
    summary:
      "Change the keys that switch between reading and editing. Alt, Ctrl, Meta, Mod and Shift all work.",
  },
  {
    name: "toolbar",
    summary:
      "Put the toolbar inside your own element instead of letting it float at the corners of the page.",
  },
  {
    name: "demo",
    summary:
      "Run the editor in production builds without saving files. Undo and redo work, and no local server is needed.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-w-0 outline-none" id="main-content">
        <article className="sheet-article">
          <section className="document-section">
            <div className="layout-band hero-canvas px-4 py-10 text-center sm:px-8 sm:py-14">
              <h1 className="sheet-hero mx-auto">Features</h1>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed tracking-[-0.015em] text-black/65 dark:text-white/65 sm:text-base">
                Onpage edits MDX files while you write. It changes only the
                block you edited; the rest of the file stays exactly as it was.
              </p>
            </div>
            <Shortcuts />
            <h2>Options</h2>
            <div className="layout-band px-4 pt-6 pb-12 sm:px-8">
              <div className="sheet-frame">
                <span className="hero-handle hero-handle-tl" />
                <span className="hero-handle hero-handle-tr" />
                <span className="hero-handle hero-handle-bl" />
                <span className="hero-handle hero-handle-br" />
                <div className="sheet-card">
                  <dl className="sheet-options hero-canvas">
                    {OPTIONS.map((item, index) => (
                      <div
                        className="flex flex-col gap-2 border-b border-(--sheet-border) px-4 py-4 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-6 sm:px-5"
                        key={item.name}
                      >
                        <dt className="flex shrink-0 items-center gap-2.5 sm:w-40">
                          <span
                            aria-hidden="true"
                            className="font-mono text-micro leading-none tracking-[0.16em] text-(--sheet-muted-foreground)"
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <code className="sheet-inline-code">{item.name}</code>
                        </dt>
                        <dd className="min-w-0 flex-1 text-sm leading-relaxed text-black/75 dark:text-white/75">
                          {item.summary}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="sheet-card-band px-4 py-4 text-sm leading-relaxed text-black/75 dark:text-white/75 sm:px-5">
                    See <Link href="/llms">LLMs</Link> for setup or agent-ready
                    documentation.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
