import { useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import {
  openBillingPortal,
  startCheckout,
  type BillingSnapshot,
  type CheckoutPlan,
} from "../../lib/api";
import { useBilling } from "../../billing/useBilling";
import { LAUNCH_NOTE } from "../planOffers";
import { PricingPanel } from "../PricingPanel";
import { QuietButton } from "./controls";
import { SettingsHeader } from "./primitives";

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

export const PlanSettings = () => {
  const { getToken } = useAuth();
  const { billing, loaded } = useBilling();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  if (!loaded) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading your plan"
        className="skeleton h-96 rounded-[26px]"
      />
    );
  }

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

  const offer = {
    busy: busy !== null,
    pending: busy === "portal" ? null : busy,
    onSelect: (plan: CheckoutPlan) => void go(plan),
    compact: true,
  };

  if (billing?.plan === "premium") {
    const lifetime = billing.interval === "lifetime";
    return (
      <>
        <SettingsHeader title="Plan" description="What you pay for, and when." />
        <BillingSummary
          billing={billing}
          lifetime={lifetime}
          busy={busy}
          onManage={() => void manage()}
        />
        {/* A lifetime buyer has nothing left to be sold. */}
        {lifetime ? (
          error && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {error}
            </p>
          )
        ) : (
          <div className="mt-4">
            <PricingPanel
              {...offer}
              title="Pay once instead"
              lede="Lifetime is $5 at launch, and goes up to $12 soon."
              plans={["monthly", "lifetime"]}
              current="monthly"
              error={error}
            />
          </div>
        )}
      </>
    );
  }

  return (
    <PricingPanel
      {...offer}
      title="Upgrade for less than a coffee"
      lede={
        billing ? (
          <>
            {billing.noteCount} of {billing.noteLimit ?? 50} saves used. Deleting
            a save does not give one back. {LAUNCH_NOTE}
          </>
        ) : (
          LAUNCH_NOTE
        )
      }
      // Without a billing read we can't claim to know the reader's plan.
      plans={billing ? undefined : ["monthly", "lifetime"]}
      current={billing ? "free" : undefined}
      error={error}
    />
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

const renewalTitle = (billing: BillingSnapshot, when: string | null) => {
  if (billing.cancelAtPeriodEnd) {
    return when ? `Access continues until ${when}` : "This plan will not renew";
  }
  if (billing.status === "past_due") {
    return when
      ? `Payment is past due. Access continues until ${when}`
      : "Payment is past due";
  }
  return when
    ? `Renews automatically on ${when}`
    : "Renews with the monthly plan";
};

/** What a paying reader needs to see and do: renewal, charge, invoices, cancel. */
const BillingSummary = ({
  billing,
  lifetime,
  busy,
  onManage,
}: {
  billing: BillingSnapshot;
  lifetime: boolean;
  busy: Busy;
  onManage: () => void;
}) => {
  const { renewal, cancelAtPeriodEnd } = billing;
  const periodEnd = renewal?.periodEnd ?? billing.currentPeriodEnd;
  const cycle = lifetime
    ? null
    : cycleProgress(renewal?.periodStart ?? null, periodEnd);
  const card = cardLabel(renewal?.cardBrand ?? null, renewal?.cardLastFour ?? null);

  return (
    <div className="rounded-[20px] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-xl font-medium tracking-[-0.03em] text-fg">
            {lifetime ? "Lifetime plan" : "Monthly plan"}
          </h2>
          <span className="rounded-full bg-tag px-2.5 py-0.5 text-xs font-medium text-tag-fg">
            Active
          </span>
        </div>
        <p className="text-sm tabular-nums text-fg-muted">
          {billing.noteCount} saves, no limit
        </p>
      </div>

      <p className="mt-3 text-sm text-fg">
        {lifetime
          ? "Paid once. It does not renew."
          : renewalTitle(billing, longDate(periodEnd))}
      </p>

      {cycle && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={cycle.total}
          aria-valuenow={cycle.day}
          aria-label={`Day ${cycle.day} of ${cycle.total}`}
        >
          <span
            className="block h-full rounded-full bg-accent"
            style={{ width: `${(cycle.day / cycle.total) * 100}%` }}
          />
        </div>
      )}

      {!lifetime && (
        <p className="mt-2.5 text-[13px] text-fg-muted">
          {cancelAtPeriodEnd ? (
            "No further charge."
          ) : (
            <>
              Next charge{" "}
              <span className="font-medium text-fg">
                {money(renewal?.amountCents ?? 200)}
              </span>
              {card && <> on {card}</>}
            </>
          )}
          {cycle && ` · Day ${cycle.day} of ${cycle.total}`}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <QuietButton onClick={onManage} disabled={busy !== null}>
          {busy === "portal" ? "Opening…" : "Payment and invoices"}
        </QuietButton>
        {!lifetime && (
          <QuietButton
            tone="danger"
            onClick={onManage}
            disabled={busy !== null || cancelAtPeriodEnd}
          >
            {cancelAtPeriodEnd ? "Cancellation scheduled" : "Cancel plan"}
          </QuietButton>
        )}
      </div>
    </div>
  );
};
