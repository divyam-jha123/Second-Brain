import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { motion, useReducedMotion } from "motion/react";
import {
  LuArrowRight,
  LuCalendar,
  LuCheck,
  LuClock,
  LuCrown,
  LuMegaphone,
  LuRocket,
  LuZap,
} from "react-icons/lu";
import {
  fetchBilling,
  openBillingPortal,
  startCheckout,
  type BillingSnapshot,
  type CheckoutPlan,
} from "../../lib/api";
import {
  LIFETIME_FEATURES,
  MONTHLY_FEATURES,
  PREMIUM_LEDE,
} from "../planOffers";
import "./plan.css";

type Busy = CheckoutPlan | "portal" | null;

const redirect = (url: string) => {
  window.location.assign(url);
};

const failureCopy = (error: unknown, fallback: string) => {
  if (!axios.isAxiosError(error)) return fallback;
  if (error.response?.status === 401 || error.response?.status === 409) {
    return "Finish signing in, then try again.";
  }
  return fallback;
};

const periodLabel = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const PlanSettings = () => {
  const { getToken } = useAuth();
  const [billing, setBilling] = useState<BillingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const token = await getToken();
        const snapshot = await fetchBilling(token);
        if (!cancelled) setBilling(snapshot);
      } catch {
        if (!cancelled) setBilling(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [getToken]);

  const premium = billing?.plan === "premium";
  const renews = periodLabel(billing?.currentPeriodEnd ?? null);

  const go = async (plan: CheckoutPlan) => {
    setError(null);
    setBusy(plan);
    try {
      const token = await getToken();
      redirect(await startCheckout(token, plan));
    } catch (cause) {
      setError(failureCopy(cause, "Checkout didn’t start. Try again in a moment."));
      setBusy(null);
    }
  };

  const manage = async () => {
    setError(null);
    setBusy("portal");
    try {
      const token = await getToken();
      redirect(await openBillingPortal(token));
    } catch (cause) {
      setError(
        failureCopy(cause, "The billing page didn’t open. Try again in a moment."),
      );
      setBusy(null);
    }
  };

  const freeLimit = billing?.noteLimit ?? 50;

  return (
    <section aria-busy={loading} className="plan-stage">
      <PaymentMark />

      <header className="plan-header">
        {!premium && (
          <p className="plan-kicker">
            <LuRocket size={13} aria-hidden />
            Launch Offer
          </p>
        )}
        <h1 className="plan-title font-hero font-extrabold text-balance text-fg">
          {premium
            ? "You have the full Brain Expo experience"
            : "Unlock the full Brain Expo experience"}
        </h1>
        <p className="plan-lede text-fg-muted">
          {premium
            ? "Unlimited saves, the extension, and your weekly advice email are already on."
            : PREMIUM_LEDE}
        </p>
        {billing && !premium && (
          <p className="plan-usage text-fg-muted">
            {billing.noteCount} of {freeLimit} saves used. Deleting a save does not give one back.
          </p>
        )}
        {premium && renews && (
          <p className="plan-usage text-tag-fg">
            {billing?.cancelAtPeriodEnd
              ? `Access continues until ${renews}.`
              : `Renews ${renews}.`}
          </p>
        )}
      </header>

      <div className="plan-grid">
        <PlanCard
          tone="green"
          icon={<LuCalendar size={18} />}
          name="Monthly Plan"
          blurb="Perfect for regular learners"
          price="$2"
          cadence="/ month"
          was="$4 / month"
          offer="Launch Offer — 50% off!"
          features={MONTHLY_FEATURES}
          actionLabel="Subscribe Monthly"
          disabled={premium || busy !== null}
          pending={busy === "monthly"}
          onAction={premium ? undefined : () => go("monthly")}
        />
        <PlanCard
          tone="violet"
          icon={<LuCrown size={18} />}
          name="Lifetime Access"
          blurb="One-time payment. Forever."
          price="$5"
          cadence="(one-time)"
          was="$12 (one-time)"
          offer="Launch Offer — 58% off!"
          features={LIFETIME_FEATURES}
          actionLabel="Get Lifetime Access"
          disabled={premium || busy !== null}
          pending={busy === "lifetime"}
          onAction={premium ? undefined : () => go("lifetime")}
          outlined
        />
      </div>

      {error && (
        <p role="alert" className="plan-alert mt-4 text-center text-sm text-danger">
          {error}
        </p>
      )}

      <div className={`plan-banner-row ${premium ? "bg-tag text-tag-fg" : "plan-banner"}`}>
        <div className="plan-banner-copy">
          <span className="plan-chip plan-chip-icon">
            <LuMegaphone size={16} />
          </span>
          <p>
            {premium ? (
              <>
                <span className="font-semibold">Premium is active.</span>{" "}
                Manage your payment method and invoices any time.
              </>
            ) : (
              <>
                <span className="font-semibold">
                  This is a limited-time launch offer!
                </span>{" "}
                Prices will increase to $4/month and $12 for lifetime access soon.
              </>
            )}
          </p>
        </div>
        {premium ? (
          <button
            type="button"
            onClick={manage}
            disabled={busy !== null}
            className="plan-chip plan-chip-pill cursor-pointer text-current transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "portal" ? "Opening…" : "Manage billing"}
            <LuArrowRight size={13} />
          </button>
        ) : (
          <span className="plan-chip plan-chip-pill">
            <LuClock size={13} />
            Grab it while it lasts!
          </span>
        )}
      </div>
    </section>
  );
};

const PlanCard = ({
  tone,
  icon,
  name,
  blurb,
  price,
  cadence,
  was,
  offer,
  features,
  actionLabel,
  disabled,
  pending,
  onAction,
  outlined = false,
}: {
  tone: "green" | "violet";
  icon: ReactNode;
  name: string;
  blurb: string;
  price: string;
  cadence: string;
  was: string;
  offer: string;
  features: string[];
  actionLabel: string;
  disabled: boolean;
  pending: boolean;
  onAction?: () => void;
  outlined?: boolean;
}) => {
  const green = tone === "green";

  return (
    <article className={`plan-card ${green ? "plan-monthly" : "plan-lifetime"}`}>
      <div className="plan-card-head">
        <span className="plan-icon">{icon}</span>
        <div>
          <h2>{name}</h2>
          <p className="plan-muted">{blurb}</p>
        </div>
      </div>

      <div className="plan-price-row">
        <p className="plan-price font-hero font-extrabold tabular-nums">{price}</p>
        <p className="plan-cadence">{cadence}</p>
        <p className="plan-strike">
          <span className="sr-only">was </span>
          {was}
        </p>
      </div>

      <p className="plan-pill">
        <LuZap size={13} aria-hidden />
        {offer}
      </p>

      <ul className="plan-features">
        {features.map((feature) => (
          <li key={feature}>
            <LuCheck size={16} className="plan-check" aria-hidden />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onAction}
        disabled={disabled || !onAction}
        className={`cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          outlined ? "plan-cta-line" : "plan-cta"
        }`}
      >
        {pending ? "Opening checkout…" : disabled && !onAction ? "Included" : actionLabel}
        {!pending && <LuArrowRight size={16} />}
      </button>
    </article>
  );
};

/** A small card mark in the corner, matching the payments reference. */
const PaymentMark = () => {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className="plan-mark"
      initial={false}
      animate={reduce ? { y: 0 } : { y: [0, -7, 0] }}
      transition={
        reduce
          ? { duration: 0 }
          : { duration: 5.5, repeat: Infinity, ease: "easeInOut" }
      }
    >
      <svg viewBox="0 0 168 132" className="w-full overflow-visible">
        <g transform="rotate(14 96 58)">
          <rect
            x="28"
            y="22"
            width="112"
            height="72"
            rx="14"
            fill="#6d4aff"
          />
          <rect x="42" y="38" width="22" height="16" rx="3" fill="#e7d9a8" />
          <path
            d="M92 70l6-14 6 14 14-2-10 10 3 14-13-8-13 8 3-14-10-10z"
            fill="#efe8ff"
          />
        </g>
        <path
          d="M142 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
          fill="#8f6cff"
        />
        <path
          d="M154 36l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z"
          fill="#c4b5fd"
        />
      </svg>
    </motion.div>
  );
};
