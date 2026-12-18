import { Fragment } from "react";
import { Keys } from "@/components/keys";
import { cn } from "@/lib/utils";

interface Shortcut {
  chords: string[][];
  label: string;
}

const FEATURED: Shortcut = {
  chords: [["⌥", "E"]],
  label: "Switch between reading and editing",
};

const GROUPS: { title: string; shortcuts: Shortcut[] }[] = [
  {
    title: "Editing",
    shortcuts: [
      {
        chords: [["Esc"], ["⌘", "S"]],
        label: "Save and leave the open block",
      },
      {
        chords: [["/"]],
        label: "Open the insert menu",
      },
    ],
  },
  {
    title: "Lists and blocks",
    shortcuts: [
      {
        chords: [["Tab"]],
        label: "Move a list item in",
      },
      {
        chords: [["⇧", "Tab"]],
        label: "Move a list item out",
      },
      {
        chords: [["⌘", "⇧", "↑"]],
        label: "Move the block up",
      },
      {
        chords: [["⌘", "⇧", "↓"]],
        label: "Move the block down",
      },
    ],
  },
  {
    title: "History",
    shortcuts: [
      {
        chords: [["⌘", "Z"]],
        label: "Undo changes in the open block",
      },
      {
        chords: [["⌘", "⇧", "Z"]],
        label: "Redo changes in the open block",
      },
      {
        chords: [["⌘", "Z"]],
        label: "Undo the last saved edit, when no block is open",
      },
      {
        chords: [["⌘", "⇧", "Z"]],
        label: "Redo the last saved edit, when no block is open",
      },
    ],
  },
];

function Chords({ chords }: { chords: string[][] }) {
  return chords.map((keys, index) => (
    <Fragment key={keys.join("+")}>
      {index > 0 ? <span aria-hidden="true">/</span> : null}
      <span className="sheet-chord">
        <Keys keys={keys} />
      </span>
    </Fragment>
  ));
}

export function Shortcuts() {
  return (
    <>
      <h2>Keyboard Shortcuts</h2>
      <div className="layout-band px-4 py-6 sm:px-8">
        <div className="sheet-frame">
          <span className="hero-handle hero-handle-tl" />
          <span className="hero-handle hero-handle-tr" />
          <span className="hero-handle hero-handle-bl" />
          <span className="hero-handle hero-handle-br" />
          <div className="sheet-card">
            <dl>
              <div className="shortcut-feature hero-canvas flex flex-col gap-3 border-b border-(--sheet-border) p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <dt>
                  <span className="block font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)">
                    Toggle
                  </span>
                  <span className="mt-1 block text-lead font-medium text-(--sheet-foreground)">
                    {FEATURED.label}
                  </span>
                </dt>
                <dd className="flex shrink-0 items-center gap-1.5">
                  <Chords chords={FEATURED.chords} />
                </dd>
              </div>
              <div className="grid sm:grid-cols-2">
                {GROUPS.map((group, groupIndex) => (
                  <div
                    className={cn(
                      "border-t border-(--sheet-border) p-4 sm:p-5",
                      groupIndex === 0 && "sm:border-r",
                      groupIndex === 2 && "sm:col-span-2"
                    )}
                    key={group.title}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="font-mono text-tiny leading-none tracking-[0.16em] text-(--sheet-muted-foreground)"
                      >
                        {String(groupIndex + 1).padStart(2, "0")}
                      </span>
                      <span className="font-mono text-tiny uppercase tracking-[0.16em] text-(--sheet-muted-foreground)">
                        {group.title}
                      </span>
                      <span
                        aria-hidden="true"
                        className="sheet-shortcut-rule"
                      />
                    </div>
                    <div
                      className={cn(
                        "mt-4 grid gap-3",
                        groupIndex === 2 && "sm:grid-cols-2 sm:gap-x-6"
                      )}
                    >
                      {group.shortcuts.map((shortcut) => (
                        <div
                          className="flex items-start justify-between gap-3 text-sm"
                          key={shortcut.label}
                        >
                          <dt className="min-w-0 text-pretty text-black/75 dark:text-white/75">
                            {shortcut.label}
                          </dt>
                          <dd className="flex shrink-0 items-center gap-1.5">
                            <Chords chords={shortcut.chords} />
                          </dd>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}
