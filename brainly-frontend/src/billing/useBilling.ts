import { useContext } from "react";
import { BillingContext } from "./billingContext";
import type { BillingContextValue } from "./billingContext";

/** The dashboard billing read. Throws outside BillingProvider. */
export const useBilling = (): BillingContextValue => {
  const value = useContext(BillingContext);
  if (!value) {
    throw new Error("useBilling must be used inside a BillingProvider");
  }
  return value;
};
