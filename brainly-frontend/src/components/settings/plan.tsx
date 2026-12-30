import { useState } from "react";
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
  openBillingPortal,
  startCheckout,
  type CheckoutPlan,
} from "../../lib/api";
import { useBilling } from "../../billing/useBilling";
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
  const { billing, loaded } = useBilling();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  if (!loaded) {
    return <section aria-busy="true" className="plan-stage" />;
  }

  const premium = billing?.plan === "premium";
  const interval = billing?.interval ?? (premium ? "monthly" : null);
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

  if (premium && billing) {
    return (
      <section className="plan-stage plan-stage-active">
        <ActivePlan
          lifetime={interval === "lifetime"}
          renews={renews}
          periodStart={billing.renewal?.periodStart ?? null}
          periodEnd={billing.renewal?.periodEnd ?? billing.currentPeriodEnd}
          amountCents={billing.renewal?.amountCents ?? null}
          cardBrand={billing.renewal?.cardBrand ?? null}
          cardLastFour={billing.renewal?.cardLastFour ?? null}
          cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
          pastDue={billing.status === "past_due"}
          noteCount={billing.noteCount}
          busy={busy}
          onLifetime={() => go("lifetime")}
          onCancel={manage}
        />

        {error && (
          <p role="alert" className="plan-alert mt-4 text-center text-sm text-danger">
            {error}
          </p>
        )}

        {interval !== "lifetime" && (
          <div className="plan-banner plan-banner-row">
            <div className="plan-banner-copy">
              <span className="plan-chip plan-chip-icon">
                <LuCrown size={16} />
              </span>
              <p>
                <span className="font-semibold">
                  Lock in Lifetime Access for $5 (one-time).
                </span>{" "}
                Switch off the monthly plan before the launch price rises to $12.
              </p>
            </div>
            <button
              type="button"
              onClick={() => go("lifetime")}
              disabled={busy !== null}
              className="plan-chip plan-chip-pill cursor-pointer text-current transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === "lifetime" ? "Opening…" : "Switch to Lifetime"}
              <LuArrowRight size={13} />
            </button>
          </div>
        )}

        <ProPerks noteCount={billing.noteCount} />

        <div className="plan-portal">
          <div>
            <p className="text-sm font-medium text-fg">Payment and invoices</p>
            <p className="mt-0.5 text-xs text-fg-muted">
              Cards, receipts, and cancellation live on the billing page.
            </p>
          </div>
          <button
            type="button"
            onClick={manage}
            disabled={busy !== null}
            className="plan-portal-btn cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "portal" ? "Opening…" : "Manage billing"}
            <LuArrowRight size={14} />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="plan-stage">
      <PaymentMark />

      <header className="plan-header">
        <p className="plan-kicker">
          <LuRocket size={13} aria-hidden />
          Launch Offer
        </p>
        <h1 className="plan-title font-hero font-extrabold text-balance text-fg">
          Unlock the full Brain Expo experience
        </h1>
        <p className="plan-lede text-fg-muted">{PREMIUM_LEDE}</p>
        {billing && (
          <p className="plan-usage text-fg-muted">
            {billing.noteCount} of {freeLimit} saves used. Deleting a save does not give one back.
          </p>
        )}
      </header>

      <PlanOfferGrid busy={busy} onSelect={(plan) => go(plan)} />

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
            <span className="font-semibold">
              This is a limited-time launch offer!
            </span>{" "}
            Prices will increase to $4/month and $12 for lifetime access soon.
          </p>
        </div>
        <span className="plan-chip plan-chip-pill">
          <LuClock size={13} />
          Grab it while it lasts!
        </span>
      </div>
    </section>
  );
};

const longDate = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

/** Day count inside the paid month. A missing start is one month before the renewal. */
const cycleProgress = (startIso: string | null, endIso: string | null) => {
  const end = endIso ? new Date(endIso) : null;
  if (!end || Number.isNaN(end.getTime())) return null;
  let start = startIso ? new Date(startIso) : null;
  if (!start || Number.isNaN(start.getTime()) || start >= end) {
    start = new Date(end);
    start.setMonth(start.getMonth() - 1);
  }
  const dayMs = 86_400_000;
  const total = Math.max(1, Math.round((end.getTime() - start.getTime()) / dayMs));
  const elapsed = Math.floor((Date.now() - start.getTime()) / dayMs) + 1;
  const day = Math.min(total, Math.max(1, elapsed));
  return { day, total };
};

const money = (cents: number) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(
    cents / 100,
  );

const cardLabel = (brand: string | null, lastFour: string | null) => {
  if (!lastFour) return null;
  const name = brand
    ? brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase()
    : "Card";
  return `${name} ···· ${lastFour}`;
};

const ActivePlan = ({
  lifetime,
  renews,
  periodStart,
  periodEnd,
  amountCents,
  cardBrand,
  cardLastFour,
  cancelAtPeriodEnd,
  pastDue,
  noteCount,
  busy,
  onLifetime,
  onCancel,
}: {
  lifetime: boolean;
  renews: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  amountCents: number | null;
  cardBrand: string | null;
  cardLastFour: string | null;
  cancelAtPeriodEnd: boolean;
  pastDue: boolean;
  noteCount: number;
  busy: Busy;
  onLifetime: () => void;
  onCancel: () => void;
}) => {
  const features = lifetime ? LIFETIME_FEATURES : MONTHLY_FEATURES;
  const when = longDate(periodEnd) ?? renews;
  const cycle = lifetime ? null : cycleProgress(periodStart, periodEnd);
  const charge = money(amountCents ?? 200);
  const card = cardLabel(cardBrand, cardLastFour);
  const renewalTitle = cancelAtPeriodEnd
    ? when
      ? `Access continues until ${when}`
      : "This plan will not renew"
    : pastDue
      ? when
        ? `Payment is past due. Access continues until ${when}`
        : "Payment is past due"
      : when
        ? `Renews automatically on ${when}`
        : "Renews with the monthly plan";

  return (
    <article className={`plan-owned ${lifetime ? "plan-lifetime" : "plan-monthly"}`}>
      <div>
        <div className="plan-card-head">
          <span className="plan-icon">
            {lifetime ? <LuCrown size={18} /> : <LuCalendar size={18} />}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2>{lifetime ? "Lifetime Access" : "Monthly Plan"}</h2>
              <span className="plan-live">
                <span className="plan-live-dot" aria-hidden />
                Active
              </span>
            </div>
            <p className="plan-muted">
              {lifetime ? "One-time payment. Forever." : "Launch offer rate locked"}
            </p>
          </div>
        </div>

        <div className="plan-price-row">
          <p className="plan-price font-hero font-extrabold tabular-nums">
            {lifetime ? "$5" : "$2"}
          </p>
          <p className="plan-cadence">{lifetime ? "(one-time)" : "/ month"}</p>
          <p className="plan-strike">
            <span className="sr-only">was </span>
            {lifetime ? "$12 (one-time)" : "$4 / month"}
          </p>
        </div>

        {lifetime ? (
          <p className="plan-renew">Paid once. It does not renew.</p>
        ) : (
          <div className="plan-renew">
            <div className="plan-renew-top">
              <p>{renewalTitle}</p>
              {cycle && (
                <p className="plan-renew-day">
                  Day {cycle.day} of {cycle.total}
                </p>
              )}
            </div>
            {cycle && (
              <div
                className="plan-renew-track"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={cycle.total}
                aria-valuenow={cycle.day}
                aria-label={`Day ${cycle.day} of ${cycle.total}`}
              >
                <span style={{ width: `${(cycle.day / cycle.total) * 100}%` }} />
              </div>
            )}
            <p className="plan-renew-charge">
              {cancelAtPeriodEnd ? (
                "No further charge."
              ) : (
                <>
                  Next charge <strong>{charge}</strong>
                  {card ? <> on {card}</> : null}
                </>
              )}
            </p>
          </div>
        )}

        {!lifetime && (
          <div className="plan-actions">
            <button
              type="button"
              onClick={onLifetime}
              disabled={busy !== null}
              className="plan-cta cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === "lifetime" ? "Opening…" : "Upgrade to Lifetime ($5)"}
              {busy !== "lifetime" && <LuArrowRight size={16} />}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={busy !== null || cancelAtPeriodEnd}
              className="plan-cta-line cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cancelAtPeriodEnd ? "Cancellation scheduled" : "Cancel Plan"}
            </button>
          </div>
        )}
      </div>

      <div className="plan-included">
        <h3>Included in your plan</h3>
        <ul className="plan-features">
          {features.map((feature) => (
            <li key={feature}>
              <LuCheck size={16} className="plan-check" aria-hidden />
              <span className="min-w-0 flex-1">{feature}</span>
              {feature === "Unlimited saves" && (
                <span className="plan-count tabular-nums">
                  {noteCount}
                  <span aria-hidden> · ∞</span>
                  <span className="sr-only"> saves, no limit</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
};

const ProPerks = ({ noteCount }: { noteCount: number }) => (
  <div className="plan-perks">
    <p className="plan-perks-label">Included with Pro Plan</p>
    <div className="plan-perk-grid">
      <article className="plan-perk">
        <p className="text-xs text-fg-muted">Saved items</p>
        <p className="plan-perk-figure font-hero font-extrabold tabular-nums text-fg">
          {noteCount}
          <span> / ∞</span>
        </p>
        <p className="text-xs text-fg-muted">Unlimited. Free stops at 50.</p>
      </article>
      <article className="plan-perk">
        <p className="text-xs text-fg-muted">Chrome extension</p>
        <p className="mt-1 text-sm font-medium text-fg">Included</p>
        <p className="mt-1 text-xs text-fg-muted">Save the tab you are on.</p>
      </article>
      <article className="plan-perk">
        <p className="text-xs text-fg-muted">Weekly advice email</p>
        <p className="mt-1 text-sm font-medium text-fg">Included</p>
        <p className="mt-1 text-xs text-fg-muted">On top of the free digest.</p>
      </article>
      <article className="plan-perk">
        <p className="text-xs text-fg-muted">Daily AI summaries</p>
        <p className="mt-1 text-sm font-medium text-fg">Included</p>
        <p className="mt-1 text-xs text-fg-muted">Key points from your saves.</p>
      </article>
    </div>
  </div>
);

export function PlanOfferGrid({
  busy,
  onSelect,
}: {
  busy: Busy;
  onSelect: (plan: CheckoutPlan) => void;
}) {
  return (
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
        disabled={busy !== null}
        pending={busy === "monthly"}
        onAction={() => onSelect("monthly")}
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
        disabled={busy !== null}
        pending={busy === "lifetime"}
        onAction={() => onSelect("lifetime")}
        outlined
      />
    </div>
  );
}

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
