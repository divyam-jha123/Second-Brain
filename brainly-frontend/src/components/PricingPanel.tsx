import type { ReactNode } from "react";
import type { CheckoutPlan } from "../lib/api";
import { Check } from "./landing/Check";
import { FREE_FEATURES, LIFETIME_FEATURES, MONTHLY_FEATURES } from "./planOffers";
import "./pricing-panel.css";

export type PlanId = "free" | CheckoutPlan;

type Offer = {
  name: string;
  tag: string;
  price: string;
  cadence: string;
  was?: string;
  line: string;
  features: string[];
};

/** The one place plan names, prices and pitch lines are written down. */
const OFFERS: Record<PlanId, Offer> = {
  free: {
    name: "Free",
    tag: "No card",
    price: "$0",
    cadence: "forever",
    line: "For trying it on your own pile of tabs.",
    features: FREE_FEATURES,
  },
  monthly: {
    name: "Monthly",
    tag: "50% off",
    price: "$2",
    cadence: "/ month",
    was: "$4",
    line: "For people who save something every day.",
    features: MONTHLY_FEATURES,
  },
  lifetime: {
    name: "Lifetime",
    tag: "58% off",
    price: "$5",
    cadence: "once",
    was: "$12",
    line: "Pay one time and keep it forever.",
    features: LIFETIME_FEATURES,
  },
};

const BUY_LABEL: Record<CheckoutPlan, string> = {
  monthly: "Subscribe monthly",
  lifetime: "Get lifetime access",
};

interface PricingPanelProps {
  title: string;
  lede: ReactNode;
  plans?: PlanId[];
  /** The plan the reader is on. Its button says so and does nothing. */
  current?: PlanId;
  /** The Free card's button, for readers without an account. */
  freeAction?: ReactNode;
  busy: boolean;
  /** Which checkout is opening right now. */
  pending: CheckoutPlan | null;
  error?: string | null;
  onSelect: (plan: CheckoutPlan) => void;
  /** Tighter type and spacing, for the settings dialog. */
  compact?: boolean;
}

/** The pricing panel. The landing page and Settings → Plan both render this. */
export const PricingPanel = ({
  title,
  lede,
  plans = ["free", "monthly", "lifetime"],
  current,
  freeAction,
  busy,
  pending,
  error,
  onSelect,
  compact = false,
}: PricingPanelProps) => {
  const actionFor = (plan: PlanId) => {
    if (plan === current) {
      return (
        <button type="button" className="pp-btn pp-current" disabled>
          Current plan
        </button>
      );
    }
    if (plan === "free") return freeAction;
    return (
      <button
        type="button"
        className={`pp-btn ${plan === "monthly" ? "pp-pri" : "pp-navy"}`}
        disabled={busy}
        onClick={() => onSelect(plan)}
      >
        {pending === plan ? "Opening checkout…" : BUY_LABEL[plan]}
      </button>
    );
  };

  return (
    <div className={`pp-panel${compact ? " pp-compact" : ""}`}>
      <div className="pp-head">
        <h2>{title}</h2>
        <p>{lede}</p>
      </div>

      <div className="pp-plans">
        {plans.map((plan) => {
          const { name, tag, price, cadence, was, line, features } = OFFERS[plan];
          return (
            <article key={plan} className={`pp-plan${plan === "monthly" ? " pp-plan-dark" : ""}`}>
              <div className="pp-plan-top">
                <h3>{name}</h3>
                <span className="pp-tag">{plan === current ? "Your plan" : tag}</span>
              </div>
              <p className="pp-price">
                <span className="pp-figure">{price}</span>
                <span>{cadence}</span>
                {was && (
                  <s>
                    <span className="sr-only">was </span>
                    {was}
                  </s>
                )}
              </p>
              <p className="pp-line">{line}</p>
              {actionFor(plan)}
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
        })}
      </div>

      {error && (
        <p role="alert" className="pp-error">
          {error}
        </p>
      )}
    </div>
  );
};
