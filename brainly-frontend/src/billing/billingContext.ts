import { createContext } from "react";
import type { BillingSnapshot } from "../lib/api";

export type BillingContextValue = {
  billing: BillingSnapshot | null;
  /** True until the dashboard's one billing read has finished. */
  loaded: boolean;
  /** Re-read after a save changes the lifetime count. Does not run on its own. */
  refresh: () => Promise<void>;
};

export const BillingContext = createContext<BillingContextValue | null>(null);
