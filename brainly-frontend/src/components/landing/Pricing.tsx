import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { startCheckout, startGuestCheckout, type CheckoutPlan } from "../../lib/api";
import { LIFETIME_FEATURES, MONTHLY_FEATURES } from "../planOffers";
import { Check } from "./Check";

const FREE_FEATURES = ["50 saves", "Weekly digest email", "Collections and tags", "Search", "Share links"];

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
 * Same prices and checkout as Settings → Plan. A signed-out buyer pays first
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
      <div className="lp-wide lp-pricing-panel">
        <div className="lp-pricing-head">
          <h2 className="lp-h2">Start free. Upgrade for less than a coffee.</h2>
          <p>Launch prices. They go up to $4 a month and $12 lifetime soon.</p>
        </div>

        <div className="lp-plans">
          <Plan
            name="Free"
            tag="No card"
            price="$0"
            cadence="forever"
            line="For trying it on your own pile of tabs."
            features={FREE_FEATURES}
            action={
              <Link className="lp-btn lp-navy" to="/sign-up">
                Start for free
              </Link>
            }
          />
          <Plan
            dark
            name="Monthly"
            tag="50% off"
            price="$2"
            cadence="/ month"
            was="$4"
            line="For people who save something every day."
            features={MONTHLY_FEATURES}
            action={
              <button type="button" className="lp-btn lp-pri" disabled={busy !== null} onClick={() => void subscribe("monthly")}>
                {busy === "monthly" ? "Opening checkout…" : "Subscribe monthly"}
              </button>
            }
          />
          <Plan
            name="Lifetime"
            tag="58% off"
            price="$5"
            cadence="once"
            was="$12"
            line="Pay one time and keep it forever."
            features={LIFETIME_FEATURES}
            action={
              <button type="button" className="lp-btn lp-navy" disabled={busy !== null} onClick={() => void subscribe("lifetime")}>
                {busy === "lifetime" ? "Opening checkout…" : "Get lifetime access"}
              </button>
            }
          />
        </div>

        {error && (
          <p role="alert" className="lp-pricing-error">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}

type PlanProps = {
  name: string;
  tag: string;
  price: string;
  cadence: string;
  was?: string;
  line: string;
  features: string[];
  action: ReactNode;
  dark?: boolean;
};

const Plan = ({ name, tag, price, cadence, was, line, features, action, dark = false }: PlanProps) => (
  <article className={`lp-plan${dark ? " lp-plan-dark" : ""}`}>
    <div className="lp-row">
      <h3>{name}</h3>
      <span className="lp-plan-tag">{tag}</span>
    </div>
    <p className="lp-plan-price">
      <span className="lp-g">{price}</span>
      <span>{cadence}</span>
      {was && (
        <s>
          <span className="sr-only">was </span>
          {was}
        </s>
      )}
    </p>
    <p className="lp-plan-line">{line}</p>
    {action}
    <ul>
      {features.map((feature) => (
        <li key={feature}>
          <Check size={17} />
          {feature}
        </li>
      ))}
    </ul>
  </article>
);
