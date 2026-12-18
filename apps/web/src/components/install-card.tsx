"use client";

import { Bot, GitBranch, Package, Terminal } from "lucide-react";
import { Fragment, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { AGENT_PROMPT } from "@/lib/llms";

const COMMANDS = {
  bun: "bun add -d @onppage/onpage",
  npm: "npm install -D @onppage/onpage",
  pnpm: "pnpm add -D @onppage/onpage",
  yarn: "yarn add @onppage/onpage -D",
} as const;

type Manager = keyof typeof COMMANDS;

const MANAGERS: Manager[] = ["npm", "pnpm", "yarn", "bun"];

const AGENTS = [
  { Icon: Bot, name: "Claude" },
  { Icon: Terminal, name: "Codex" },
];

const LINKS = [
  {
    href: "https://github.com/1xcoder-1/on_page",
    Icon: GitBranch,
    label: "GitHub",
  },
  {
    href: "https://www.npmjs.com/package/@onppage/onpage",
    Icon: Package,
    label: "npm",
  },
];

function ManagerSwitch({
  onChange,
  value,
}: {
  onChange: (manager: Manager) => void;
  value: Manager;
}) {
  return (
    <div
      aria-label="Package manager"
      className="sheet-segmented"
      role="radiogroup"
    >
      <span
        aria-hidden="true"
        className="sheet-segmented-thumb"
        style={{ translate: `${MANAGERS.indexOf(value) * 100}% 0` }}
      />
      {MANAGERS.map((manager) => (
        <label
          className="sheet-segmented-option"
          data-active={manager === value}
          key={manager}
        >
          <input
            checked={manager === value}
            className="sr-only"
            name="manager"
            onChange={() => onChange(manager)}
            type="radio"
            value={manager}
          />
          {manager}
        </label>
      ))}
    </div>
  );
}

export function InstallCard() {
  const [manager, setManager] = useState<Manager>("npm");
  const command = COMMANDS[manager];
  const [program, ...args] = command.split(" ");

  return (
    <div className="layout-band px-4 py-6 sm:px-8">
      <div className="sheet-frame">
        <span className="hero-handle hero-handle-tl" />
        <span className="hero-handle hero-handle-tr" />
        <span className="hero-handle hero-handle-bl" />
        <span className="hero-handle hero-handle-br" />
        <div className="sheet-card">
          <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
            <ManagerSwitch onChange={setManager} value={manager} />
            <div className="flex flex-1 gap-2 sm:justify-end">
              {LINKS.map(({ href, Icon, label }) => (
                <a
                  className="sheet-button sheet-button-outline flex-1 sm:flex-none"
                  href={href}
                  key={label}
                  rel="noopener"
                  target="_blank"
                >
                  <Icon className="size-4" />
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="sheet-card-band flex items-center gap-2 pr-2 pl-4 py-1.5">
            <code className="flex-1 truncate font-mono text-xs">
              <span>{program}</span> <span>{args.join(" ")}</span>
            </code>
            <CopyButton label="Copy command" size="md" text={command} />
          </div>
          <div className="sheet-card-band flex items-center gap-2 pr-2 pl-4 py-1.5">
            <span className="flex-1 truncate text-xs text-(--sheet-muted-foreground)">
              <span className="sm:hidden">
                Or install with an{" "}
                {AGENTS.map(({ Icon, name }) => (
                  <Icon
                    className="mb-0.5 ml-1 inline-block size-3.5"
                    key={name}
                  />
                ))}{" "}
                agent.
              </span>
              <span className="max-sm:hidden">
                Or install with{" "}
                {AGENTS.map(({ Icon, name }, index) => (
                  <Fragment key={name}>
                    {index > 0 && ", "}
                    <span className="whitespace-nowrap font-medium text-(--sheet-foreground)">
                      <Icon className="mr-1 mb-0.5 inline-block size-3.5" />
                      {name}
                    </span>
                  </Fragment>
                ))}{" "}
                or other agents.
              </span>
            </span>
            <CopyButton label="Copy prompt" size="md" text={AGENT_PROMPT} />
          </div>
        </div>
      </div>
    </div>
  );
}
