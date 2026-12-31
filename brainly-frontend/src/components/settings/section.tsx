import type { ReactNode } from "react";

/** Bordered container for a section's body. */
export const SettingsCard = ({ children }: { children: ReactNode }) => (
  <div className="rounded-[20px] border border-line bg-surface px-5 py-4">{children}</div>
);
