import type { ReactNode } from "react";

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="sheet-kbd">{children}</kbd>;
}
