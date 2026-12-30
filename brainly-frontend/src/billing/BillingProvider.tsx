import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@clerk/react";
import { useLocation } from "react-router-dom";
import { fetchBilling, type BillingSnapshot } from "../lib/api";
import { BillingContext } from "./billingContext";

/**
 * One billing read per visit to the dashboard. Plan, usage, and renewal are
 * then shared, so opening settings or the account menu does not ask again.
 */
export const BillingProvider = ({ children }: { children: ReactNode }) => {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { pathname } = useLocation();
  const [billing, setBilling] = useState<BillingSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const getTokenRef = useRef(getToken);
  const visit = useRef<string | null>(null);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  const load = useCallback(async () => {
    try {
      const token = await getTokenRef.current();
      setBilling(await fetchBilling(token));
    } catch {
      setBilling(null);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || pathname !== "/dashboard") {
      visit.current = null;
      return;
    }
    if (visit.current === "dashboard") return;
    visit.current = "dashboard";
    void load();
  }, [isLoaded, isSignedIn, pathname, load]);

  // Coming back from the billing portal restores this page from cache, so the
  // visit above does not run again. Read the plan once more on that return.
  useEffect(() => {
    const onReturn = (event: PageTransitionEvent | Event) => {
      if ("persisted" in event && !event.persisted) return;
      if (document.visibilityState === "hidden") return;
      if (window.location.pathname !== "/dashboard") return;
      void load();
    };
    window.addEventListener("pageshow", onReturn);
    return () => window.removeEventListener("pageshow", onReturn);
  }, [load]);

  const refresh = useCallback(async () => {
    if (!isSignedIn) return;
    await load();
  }, [isSignedIn, load]);

  const value = useMemo(
    () => ({ billing, loaded, refresh }),
    [billing, loaded, refresh],
  );

  return (
    <BillingContext.Provider value={value}>{children}</BillingContext.Provider>
  );
};
