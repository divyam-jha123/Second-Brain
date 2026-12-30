import type { ReactNode } from "react";
import { LuCheck, LuCircleCheck, LuLock, LuSparkles } from "react-icons/lu";
import { useBilling } from "../../billing/useBilling";
import { SUPPORT_EMAIL } from "../../config";
import { useExtensionBridge } from "../../hooks/useExtensionBridge";
import { SettingsHeader } from "./primitives";
import { useSettingsDialog } from "./useSettingsDialog";

const FREE_POINTS = [
  "One-click save on Chrome, Edge, and Brave",
  "Auto-organize directly into your Collections",
  "Instant sync across your entire workspace",
];

const Panel = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-line bg-card px-5 py-6 sm:px-7">
    {children}
  </div>
);

const Mark = ({
  tone,
  children,
}: {
  tone: "quiet" | "accent";
  children: ReactNode;
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${
      tone === "accent"
        ? "bg-accent-soft text-accent-soft-fg"
        : "bg-surface text-fg-muted ring-1 ring-line"
    }`}
  >
    {children}
  </span>
);

const Points = ({ items }: { items: string[] }) => (
  <ul className="mt-5 flex flex-col gap-2.5">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2.5 text-sm text-fg">
        <LuCheck className="mt-0.5 shrink-0 text-accent" size={16} aria-hidden />
        <span className="leading-snug">{item}</span>
      </li>
    ))}
  </ul>
);

const FinePrint = ({ children }: { children: ReactNode }) => (
  <p className="mt-3 text-center text-xs leading-relaxed text-fg-muted">{children}</p>
);

const EarlyAccess = () => (
  <Panel>
    <Mark tone="accent">
      <LuSparkles size={12} aria-hidden />
      Pro early access
    </Mark>
    <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-fg text-balance">
      Browser Extension — Rolling Out Soon
    </h2>
    <p className="mt-2 text-sm leading-relaxed text-fg-muted">
      We&apos;re finalizing the Brain Expo extension for Chrome, Edge, and Brave.
      As a Pro member, you&apos;re first in line — we&apos;ll email you a personal
      install link as soon as your access is ready.
    </p>
    <div className="mt-5 flex items-center gap-2.5 rounded-lg bg-accent-soft px-3.5 py-3 text-sm text-fg">
      <LuCircleCheck className="shrink-0 text-[#15803d] dark:text-[#4ade80]" size={18} aria-hidden />
      <span>Priority access enabled for your Pro account</span>
    </div>
    <a
      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Browser extension early access")}`}
      className="mt-4 flex w-full cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-card px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      Message us for early access
    </a>
    <FinePrint>Launching first on Chrome, Edge, and Brave. Firefox support follows.</FinePrint>
  </Panel>
);

const Connected = () => (
  <Panel>
    <Mark tone="accent">
      <LuCircleCheck size={12} aria-hidden />
      Connected
    </Mark>
    <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-fg text-balance">
      Extension connected
    </h2>
    <p className="mt-2 text-sm leading-relaxed text-fg-muted">
      You&apos;re all set. Click the Brain Expo icon in your toolbar to save the
      page you&apos;re on.
    </p>
    <Points
      items={[
        "Add tags while saving to keep things sorted",
        "YouTube, Twitter, and articles are detected automatically",
      ]}
    />
    <FinePrint>Works on Chrome, Edge, and Brave.</FinePrint>
  </Panel>
);

const Unlock = ({ onUpgrade }: { onUpgrade: () => void }) => (
  <Panel>
    <Mark tone="quiet">
      <LuLock size={12} aria-hidden />
      Pro feature
    </Mark>
    <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-fg text-balance">
      Unlock the Browser Extension
    </h2>
    <p className="mt-2 text-sm leading-relaxed text-fg-muted">
      Save articles, tweets, YouTube videos, and highlights from any tab in one
      click — synced instantly to your Brain.
    </p>
    <Points items={FREE_POINTS} />
    <button
      type="button"
      onClick={onUpgrade}
      className="mt-6 w-full cursor-pointer rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      Upgrade to Pro
    </button>
    <FinePrint>Available exclusively on the Pro plan.</FinePrint>
  </Panel>
);

export const ExtensionSettings = () => {
  const { billing, loaded } = useBilling();
  const { status } = useExtensionBridge();
  const { open } = useSettingsDialog();
  const pro = billing?.entitlements.extension === true;

  return (
    <>
      <SettingsHeader
        title="Browser extension"
        description="Save any page to your Brain without opening the app."
      />

      {!loaded && (
        <div
          aria-busy="true"
          aria-label="Loading your plan"
          className="h-64 animate-pulse rounded-xl bg-skeleton"
        />
      )}

      {loaded && !billing && (
        <p role="alert" className="text-sm leading-relaxed text-fg-muted">
          We couldn&apos;t read your plan. Refresh the page, then open Extension
          again.
        </p>
      )}

      {loaded && billing && !pro && (
        <Unlock onUpgrade={() => open("plan")} />
      )}

      {loaded && pro && status === "checking" && (
        <div
          aria-busy="true"
          aria-label="Checking this browser"
          className="h-64 animate-pulse rounded-xl bg-skeleton"
        />
      )}

      {loaded && pro && status === "connected" && <Connected />}

      {loaded && pro && status === "not_installed" && <EarlyAccess />}
    </>
  );
};
