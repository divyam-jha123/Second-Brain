import { useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import {
  LuClock,
  LuMegaphone,
  LuRocket,
} from "react-icons/lu";
import { startCheckout, startGuestCheckout, type CheckoutPlan } from "../../lib/api";
import { PREMIUM_LEDE } from "../planOffers";
import { PlanOfferGrid } from "../settings/plan";
import "../settings/plan.css";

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
 * Same launch prices and subscribe buttons as Settings → Plan.
 * A signed-out buyer pays first and creates an account afterwards.
 */
export function Pricing() {
  const { getToken, isSignedIn } = useAuth();
  const [busy, setBusy] = useState<CheckoutPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subscribe = async (plan: CheckoutPlan) => {
    setError(null);
    setBusy(plan);
    try {
      const url = isSignedIn
        ? await startCheckout(await getToken(), plan)
        : await startGuestCheckout(plan);
      redirect(url);
    } catch (cause) {
      setError(failureCopy(cause));
      setBusy(null);
    }
  };

  return (
    <section id="pricing" className="scroll-mt-24 bg-[#F8FAFC] px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="plan-header">
          <p className="plan-kicker">
            <LuRocket size={13} aria-hidden />
            Launch Offer
          </p>
          <h2 className="font-hero text-[30px] font-extrabold leading-[1.12] tracking-tight text-balance text-[#0F172A] sm:text-[40px]">
            Unlock the full Brain Expo experience
          </h2>
          <p className="plan-lede text-[#475569]">{PREMIUM_LEDE}</p>
        </header>

        <PlanOfferGrid busy={busy} onSelect={(plan) => void subscribe(plan)} />

        {error && (
          <p role="alert" className="plan-alert mt-4 text-center text-sm text-danger">
            {error}
          </p>
        )}

        <div className="plan-banner plan-banner-row">
          <div className="plan-banner-copy">
            <span className="plan-chip plan-chip-icon">
              <LuMegaphone size={16} />
            </span>
            <p>
              <span className="font-semibold">This is a limited-time launch offer!</span>{" "}
              Prices will increase to $4/month and $12 for lifetime access soon.
            </p>
          </div>
          <span className="plan-chip plan-chip-pill">
            <LuClock size={13} />
            Grab it while it lasts!
          </span>
        </div>
      </div>
    </section>
  );
}
