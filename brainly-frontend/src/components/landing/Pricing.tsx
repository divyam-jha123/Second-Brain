import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/react";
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
  LIFETIME_FEATURES,
  MONTHLY_FEATURES,
  PREMIUM_LEDE,
} from "../planOffers";
import "../settings/plan.css";

/**
 * Same launch prices as Settings → Plan. A signed-in reader goes straight to
 * that page; everyone else creates an account first.
 */
export function Pricing() {
  const { isSignedIn } = useAuth();
  const to = isSignedIn ? "/dashboard?settings=plan" : "/sign-up";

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

        <div className="plan-grid">
          <PriceCard
            tone="green"
            icon={<LuCalendar size={18} />}
            name="Monthly Plan"
            blurb="Perfect for regular learners"
            price="$2"
            cadence="/ month"
            was="$4 / month"
            offer="Launch Offer — 50% off!"
            features={MONTHLY_FEATURES}
            action="Subscribe Monthly"
            to={to}
          />
          <PriceCard
            tone="violet"
            icon={<LuCrown size={18} />}
            name="Lifetime Access"
            blurb="One-time payment. Forever."
            price="$5"
            cadence="(one-time)"
            was="$12 (one-time)"
            offer="Launch Offer — 58% off!"
            features={LIFETIME_FEATURES}
            action="Get Lifetime Access"
            to={to}
            outlined
          />
        </div>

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

const PriceCard = ({
  tone,
  icon,
  name,
  blurb,
  price,
  cadence,
  was,
  offer,
  features,
  action,
  to,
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
  action: string;
  to: string;
  outlined?: boolean;
}) => (
  <article className={`plan-card ${tone === "green" ? "plan-monthly" : "plan-lifetime"}`}>
    <div className="plan-card-head">
      <span className="plan-icon">{icon}</span>
      <div>
        <h3>{name}</h3>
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

    <Link to={to} className={outlined ? "plan-cta-line" : "plan-cta"}>
      {action}
      <LuArrowRight size={16} />
    </Link>
  </article>
);
