import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { startCheckout, startGuestCheckout, type CheckoutPlan } from "../../lib/api";
import { LAUNCH_NOTE } from "../planOffers";
import { PricingPanel } from "../PricingPanel";

const redirect = (url: string) => {
  window.location.assign(url);
};

const failureCopy = (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    return "Finish signing in, then try again.";
  }
  return "Checkout didn’t start. Try again in a moment.";
};

/**
 * Same panel, prices and checkout as Settings → Plan. A signed-out buyer pays first
 * and creates an account afterwards.
 */
export function Pricing() {
  const { getToken, isSignedIn } = useAuth();
  const [busy, setBusy] = useState<CheckoutPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subscribe = async (plan: CheckoutPlan) => {
    setError(null);
    setBusy(plan);
    try {
      const url = isSignedIn ? await startCheckout(await getToken(), plan) : await startGuestCheckout(plan);
      redirect(url);
    } catch (cause) {
      setError(failureCopy(cause));
      setBusy(null);
    }
  };

  return (
    <section id="pricing" className="lp-pricing">
      <div className="lp-wide">
        <PricingPanel
          title="Start free. Upgrade for less than a coffee."
          lede={LAUNCH_NOTE}
          freeAction={
            <Link className="pp-btn pp-navy" to="/sign-up">
              Start for free
            </Link>
          }
          busy={busy !== null}
          pending={busy}
          error={error}
          onSelect={(plan) => void subscribe(plan)}
        />
      </div>
    </section>
  );
}
