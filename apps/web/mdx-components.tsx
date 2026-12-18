import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ReactNode } from "react";
import { Gradient } from "@/components/gradient";
import { Diff } from "@/components/graphics/diff";
import { Pixels } from "@/components/graphics/pixels";
import { Source } from "@/components/graphics/source";
import { Kbd } from "@/components/kbd";
import { Alert } from "@/components/page/alert";
import { CodeCard, textOf } from "@/components/page/code-card";
import { Heading2, Heading3 } from "@/components/page/heading";
import { Section } from "@/components/page/section";
import {
  INLINE_CODE,
  LINK,
  TABLE_CELL,
  TABLE_HEAD,
  TABLE_ROW,
} from "@/components/page/surface";

function slug(children: ReactNode) {
  return textOf(children)
    .toLowerCase()
    .replace(/[`().]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function Code({ className, ...props }: ComponentProps<"code">) {
  const isBlock =
    "data-language" in props || className?.startsWith("language-");
  return <code className={isBlock ? className : INLINE_CODE} {...props} />;
}

const components: MDXComponents = {
  a: ({ children, ...props }) => (
    <a className={LINK} {...props}>
      {children}
    </a>
  ),
  Alert,
  code: Code,
  Diff,
  figure: ({ children }) => <div className="contents">{children}</div>,
  Gradient,
  h2: ({ children, id }) => (
    <Heading2 id={id ?? slug(children)}>{children}</Heading2>
  ),
  h3: ({ children, id }) => (
    <Heading3 id={id ?? slug(children)}>{children}</Heading3>
  ),
  Kbd,
  li: (props) => (
    <li
      className="my-2 pl-1 marker:text-muted-foreground [&>ol]:my-2 [&>p]:mb-2 [&>ul]:my-2"
      {...props}
    />
  ),
  ol: (props) => <ol className="my-6 list-decimal pl-6" {...props} />,
  p: (props) => <p className="mb-6" {...props} />,
  Pixels,
  pre: ({ children, ...props }) => (
    <CodeCard text={textOf(children)}>
      <pre
        className="shiki min-w-full pr-10 font-mono text-small leading-[1.7] outline-none [&>code]:block [&>code]:w-max [&>code]:min-w-full [&>code]:font-[inherit]"
        tabIndex={-1}
        {...props}
      >
        {children}
      </pre>
    </CodeCard>
  ),
  Section,
  Source,
  strong: (props) => (
    <strong className="font-[550] text-foreground" {...props} />
  ),
  table: (props) => (
    <div className="layout-band min-w-0" data-layout-surface="">
      <div className="group/card flex min-w-0 flex-col overflow-hidden rounded-none bg-card py-0 text-sm text-card-foreground shadow-md [--card-spacing:--spacing(4)]">
        <div className="relative w-full overflow-visible">
          <table className="w-full caption-bottom text-sm" {...props} />
        </div>
      </div>
    </div>
  ),
  tbody: (props) => <tbody className="[&_tr:last-child]:border-0" {...props} />,
  td: (props) => <td className={TABLE_CELL} {...props} />,
  th: (props) => <th className={TABLE_HEAD} {...props} />,
  thead: (props) => <thead className="[&_tr]:border-b" {...props} />,
  tr: (props) => <tr className={TABLE_ROW} {...props} />,
  ul: (props) => <ul className="my-6 list-disc pl-6" {...props} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
