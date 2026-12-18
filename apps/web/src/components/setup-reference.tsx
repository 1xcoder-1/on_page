import pierreDarkVibrant from "@pierre/theme/pierre-dark-vibrant";
import pierreLightVibrant from "@pierre/theme/pierre-light-vibrant";
import { type CSSProperties, Fragment } from "react";
import { codeToTokens, type ThemeRegistrationAny } from "shiki";
import { CopyButton } from "@/components/copy-button";
import { SETUP } from "@/lib/llms";
import { cn } from "@/lib/utils";

function InlineText({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    index % 2 === 1 ? (
      <code className="sheet-inline-code" key={index}>
        {part}
      </code>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  );
}

export async function SetupReference() {
  const entries = await Promise.all(
    SETUP.map(async (entry) => {
      const { tokens } = await codeToTokens(entry.code, {
        lang: entry.lang,
        themes: {
          dark: pierreDarkVibrant as unknown as ThemeRegistrationAny,
          light: pierreLightVibrant as unknown as ThemeRegistrationAny,
        },
      });
      return { ...entry, tokens };
    })
  );

  const groups = [...new Set(entries.map((entry) => entry.group))].map(
    (name) => ({
      entries: entries.filter((entry) => entry.group === name),
      name,
    })
  );

  return (
    <>
      <h2>Setup reference</h2>
      <p>
        The snippets below cover Next.js, Astro and Vite. The plugin and the
        local server only run in development, so nothing changes in production.
      </p>
      {groups.map((group) => (
        <Fragment key={group.name}>
          {group.entries.map((entry, index) => (
            <div
              className={cn(
                "layout-band px-4 sm:px-8",
                index === 0 ? "pt-8 pb-6" : "py-6"
              )}
              key={`${entry.title}-${index}`}
            >
              {index === 0 ? (
                <h3 className="mb-5 text-base font-semibold text-(--sheet-foreground)">
                  {group.name}
                </h3>
              ) : null}
              <div className="sheet-frame">
                <span className="hero-handle hero-handle-tl" />
                <span className="hero-handle hero-handle-tr" />
                <span className="hero-handle hero-handle-bl" />
                <span className="hero-handle hero-handle-br" />
                <div className="sheet-card">
                  <div className="flex items-center justify-between gap-2 py-2 pr-2 pl-4">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-mono text-xs font-medium text-(--sheet-foreground)">
                        {entry.title}
                      </span>
                      <span className="text-micro tracking-[0.08em] text-(--sheet-muted-foreground) uppercase">
                        {entry.lang}
                      </span>
                    </div>
                    <CopyButton
                      label={`Copy ${entry.title}`}
                      size="sm"
                      text={entry.code}
                    />
                  </div>
                  <div className="sheet-card-band px-4 py-5 sm:px-5">
                    <p className="setup-lead mb-4 text-sm leading-relaxed text-black/75 dark:text-white/75">
                      <InlineText text={entry.lead} />
                    </p>
                    <pre className="shiki setup-code">
                      <code>
                        {entry.tokens.map((line, lineIndex) => (
                          <Fragment key={lineIndex}>
                            {line.map((token, tokenIndex) => (
                              <span
                                key={tokenIndex}
                                style={token.htmlStyle as CSSProperties}
                              >
                                {token.content}
                              </span>
                            ))}
                            {lineIndex < entry.tokens.length - 1 ? "\n" : null}
                          </Fragment>
                        ))}
                      </code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </Fragment>
      ))}
    </>
  );
}
