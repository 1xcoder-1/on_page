import type { Metadata } from "next";
import { AgentPrompt } from "@/components/agent-prompt";
import { SetupReference } from "@/components/setup-reference";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  AGENT_PROMPT,
  AGENT_PROMPT_INTRO,
  AGENT_PROMPT_OUTRO,
  AGENT_PROMPT_STEPS,
} from "@/lib/llms";

export const metadata: Metadata = {
  alternates: { canonical: "/llms" },
  openGraph: {
    title: "LLMs — Onpage",
    url: "/llms",
  },
  title: "LLMs — Onpage",
};

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="min-w-0 outline-none" id="main-content">
        <article className="text-base leading-relaxed wrap-break-word tracking-[-0.015em] text-black/75 dark:text-white/75">
          <div className="document-section">
            <div className="layout-band hero-canvas px-4 py-10 text-center sm:px-8 sm:py-14">
              <h1 className="sheet-hero mx-auto">Set up with an agent.</h1>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed tracking-[-0.015em] text-black/65 dark:text-white/65 sm:text-base">
                Copy the prompt below and paste it into Claude, Codex, or any
                coding agent. It adds Onpage to your Next.js MDX app and leaves
                the rest alone.
              </p>
            </div>
            <AgentPrompt
              intro={AGENT_PROMPT_INTRO}
              outro={AGENT_PROMPT_OUTRO}
              prompt={AGENT_PROMPT}
              steps={[...AGENT_PROMPT_STEPS]}
            />
            <SetupReference />
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
