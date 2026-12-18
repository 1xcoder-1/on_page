import { Fragment } from "react";
import { Kbd } from "@/components/kbd";

const OTHER: Record<string, string> = { "⌘": "Ctrl", "⌥": "Alt" };

export function Keys({ keys, spaced }: { keys: string[]; spaced?: boolean }) {
  return keys.map((key, index) => {
    const other = OTHER[key];
    return (
      <Fragment key={`${index}-${key}`}>
        {spaced && index > 0 && " "}
        <Kbd>{key}</Kbd>
        {other ? (
          <>
            <span aria-hidden="true">/</span>
            <Kbd>{other}</Kbd>
          </>
        ) : null}
      </Fragment>
    );
  });
}
