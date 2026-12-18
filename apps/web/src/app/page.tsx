import { Onpage } from "@onppage/onpage";
import { Comparison } from "@/components/comparison";
import { Faq } from "@/components/faq";
import { FinePointer } from "@/components/fine-pointer";
import { Hero } from "@/components/hero";
import { InstallCard } from "@/components/install-card";
import { Shortcuts } from "@/components/shortcuts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToolbarGraphic } from "@/components/toolbar-graphic";
import { version } from "../../../../package.json";
import Content from "./content.mdx";
import { CONTENT, source } from "./source";

export default function Page() {
  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-md"
        href="#main-content"
      >
        Skip to content
      </a>
      <SiteHeader version={version} />
      <main className="min-w-0 outline-none" id="main-content">
        <article className="text-base leading-relaxed wrap-break-word tracking-[-0.015em] text-black/75 dark:text-white/75">
          <div className="document-section">
            <Hero />
            <ToolbarGraphic />
            <InstallCard />
            <Content />
            <Shortcuts />
            <Comparison />
            <Faq />
          </div>
        </article>
      </main>
      <SiteFooter />
      <FinePointer>
        {process.env.NODE_ENV === "development" && <Onpage />}
      </FinePointer>
      {process.env.NODE_ENV !== "development" && (
        <Onpage
          demo={{
            smartypants: { dashes: false },
            sources: { [CONTENT]: source },
          }}
        />
      )}
    </>
  );
}
