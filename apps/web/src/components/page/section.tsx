import type { ReactNode } from "react";

export function Section({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <section aria-label={label} className="document-section">
      {children}
    </section>
  );
}
