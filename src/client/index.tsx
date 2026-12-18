import { useEffect } from "react";
import type { OnpageOptions } from "../shared/config";
import { configured } from "./api";

export interface OnpageProps {
  demo?: OnpageOptions & { sources: Record<string, string> };
  shortcut?: string;
  toolbar?: string;
}

export function Onpage({ demo, shortcut, toolbar }: OnpageProps) {
  useEffect(() => {
    if (!(demo || configured)) {
      return;
    }
    const closing = new AbortController();
    const load = async () => {
      const { mount } = await import("./mount");
      if (!closing.signal.aborted) {
        closing.signal.addEventListener(
          "abort",
          mount({ demo, shortcut, toolbar })
        );
      }
    };
    load();

    return () => closing.abort();
  }, [demo, shortcut, toolbar]);

  return null;
}
