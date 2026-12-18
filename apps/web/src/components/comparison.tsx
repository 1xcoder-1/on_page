import { CircleSlash, SquarePen } from "lucide-react";
import { cn } from "@/lib/utils";

const ROWS = [
  {
    onpage: "The page you see",
    keystatic: "A separate admin page",
    tina: "Visual editing on the page",
  },
  {
    onpage: "One plugin and one component",
    keystatic: "A config file and an admin page",
    tina: "A config file and a server",
  },
  {
    onpage: "Nothing: it only runs while you write",
    keystatic: "An admin screen",
    tina: "Scripts and a content service",
  },
  {
    onpage: "The server you already run",
    keystatic: "GitHub or local files",
    tina: "Tina Cloud or your own server",
  },
] as const;

const HEADINGS = ["", "Onpage", "Keystatic", "Tina"] as const;
const FEATURE_LABELS = ["Where you edit", "Setup", "Production", "Hosting"];
const UNTOUCHED = ["Component code", "Component settings", "Imports"];

export function Comparison() {
  return (
    <>
      <h2>How It Compares</h2>
      <p>
        Keystatic and Tina are content management systems. Onpage is a small
        editor on top of the page you already have: no admin page, no separate
        content service, no second place to look.
      </p>
      <div className="layout-band px-4 py-6 sm:px-8">
        <div className="sheet-frame">
          <span className="hero-handle hero-handle-tl" />
          <span className="hero-handle hero-handle-tr" />
          <span className="hero-handle hero-handle-bl" />
          <span className="hero-handle hero-handle-br" />
          <div className="sheet-card">
            <div className="hero-canvas hidden md:block">
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="border-b border-(--sheet-border)">
                    <th className="w-[20%] px-4 py-3" scope="col">
                      <span className="sr-only">Feature</span>
                    </th>
                    {HEADINGS.map((heading, index) =>
                      index === 0 ? null : (
                        <th
                          className={cn(
                            "px-4 py-3 text-xs font-medium",
                            index === 1
                              ? "border-x border-(--sheet-border) bg-(--sheet-background) text-(--sheet-foreground)"
                              : "text-(--sheet-muted-foreground)"
                          )}
                          key={heading}
                          scope="col"
                        >
                          {index === 1 ? (
                            <span className="inline-flex items-center gap-1.5">
                              <SquarePen
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              {heading}
                            </span>
                          ) : (
                            heading
                          )}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row, rowIndex) => (
                    <tr
                      className="border-b border-(--sheet-border) last:border-b-0"
                      key={row.onpage}
                    >
                      <th className="px-4 py-4 align-top" scope="row">
                        <span className="block font-mono text-tiny leading-none tracking-[0.16em] text-(--sheet-muted-foreground)">
                          {String(rowIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="mt-2 block text-xs leading-snug font-medium text-(--sheet-muted-foreground)">
                          {FEATURE_LABELS[rowIndex]}
                        </span>
                      </th>
                      <td className="border-x border-(--sheet-border) bg-(--sheet-background) px-4 py-4 align-top text-sm leading-snug text-(--sheet-foreground)">
                        {row.onpage}
                      </td>
                      <td className="px-4 py-4 align-top text-sm leading-snug text-black/65 dark:text-white/65">
                        {row.keystatic}
                      </td>
                      <td className="px-4 py-4 align-top text-sm leading-snug text-black/65 dark:text-white/65">
                        {row.tina}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="hero-canvas grid gap-3 p-3 md:hidden">
              {ROWS.map((row, rowIndex) => (
                <div
                  className="border border-(--sheet-border) bg-(--sheet-card) p-3"
                  key={row.onpage}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-tiny leading-none tracking-[0.16em] text-(--sheet-muted-foreground)">
                      {String(rowIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xs font-medium text-(--sheet-muted-foreground)">
                      {FEATURE_LABELS[rowIndex]}
                    </span>
                  </div>
                  <div className="mt-3 border border-(--sheet-border) bg-(--sheet-background) px-3 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-tiny uppercase tracking-[0.14em] text-(--sheet-muted-foreground)">
                      <SquarePen aria-hidden="true" className="size-3" />
                      {HEADINGS[1]}
                    </div>
                    <div className="mt-1.5 text-sm leading-snug text-(--sheet-foreground)">
                      {row.onpage}
                    </div>
                  </div>
                  <div className="mt-2 grid gap-2">
                    <div className="flex gap-3 border border-(--sheet-border) px-3 py-2">
                      <span className="w-16 shrink-0 pt-0.5 font-mono text-tiny uppercase tracking-[0.12em] text-(--sheet-muted-foreground)">
                        {HEADINGS[2]}
                      </span>
                      <span className="min-w-0 flex-1 text-sm leading-snug text-black/65 dark:text-white/65">
                        {row.keystatic}
                      </span>
                    </div>
                    <div className="flex gap-3 border border-(--sheet-border) px-3 py-2">
                      <span className="w-16 shrink-0 pt-0.5 font-mono text-tiny uppercase tracking-[0.12em] text-(--sheet-muted-foreground)">
                        {HEADINGS[3]}
                      </span>
                      <span className="min-w-0 flex-1 text-sm leading-snug text-black/65 dark:text-white/65">
                        {row.tina}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <h2>What It Doesn&apos;t Edit</h2>
      <div className="layout-band px-4 py-6 sm:px-8">
        <div className="sheet-frame">
          <span className="hero-handle hero-handle-tl" />
          <span className="hero-handle hero-handle-tr" />
          <span className="hero-handle hero-handle-bl" />
          <span className="hero-handle hero-handle-br" />
          <div className="sheet-card">
            <div className="hero-canvas grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:items-center lg:gap-8">
              <div className="border border-dashed border-(--sheet-border) bg-(--sheet-background) p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)">
                    Left as written
                  </span>
                  <CircleSlash
                    aria-hidden="true"
                    className="size-3.5 text-(--sheet-muted-foreground)"
                    strokeWidth={1.7}
                  />
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  {UNTOUCHED.map((label) => (
                    <div
                      className="flex items-center gap-2 border border-(--sheet-border) bg-(--sheet-card) px-3 py-2 font-mono text-xs text-(--sheet-muted-foreground)"
                      key={label}
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-(--sheet-muted-foreground)"
                      />
                      {label}
                    </div>
                  ))}
                </div>
              </div>
              <p className="min-w-0 text-lead leading-relaxed tracking-[-0.015em] text-black/75 dark:text-white/75">
                Onpage edits the blocks on the page: headings, paragraphs,
                lists, quotes, tables, tasks, code, images and file settings.
                Custom components and imports are left exactly as you wrote
                them. If a block comes from a component, change the component in
                your editor and Onpage keeps showing it in place.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
