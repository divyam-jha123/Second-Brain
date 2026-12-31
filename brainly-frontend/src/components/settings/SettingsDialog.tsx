import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import {
  LuBell,
  LuCreditCard,
  LuDatabase,
  LuPalette,
  LuPuzzle,
  LuShare,
  LuTag,
  LuUser,
  LuX,
} from "react-icons/lu";
import { AccountPane } from "./AccountPane";
import { AppearanceSettings } from "./appearance";
import { ExtensionSettings } from "./extension";
import { SharingSettings } from "./sharing";
import { TagSettings } from "./tags";
import { EmailSettings } from "./email";
import { DataSettings } from "./stubs";
import { PlanSettings } from "./plan";
import { SettingsErrorBoundary } from "./SettingsErrorBoundary";
import type { SettingsSection } from "./settingsDialogContext";

const SECTIONS: {
  id: SettingsSection;
  label: string;
  icon: ReactNode;
}[] = [
  { id: "account", label: "Account", icon: <LuUser size={16} /> },
  { id: "appearance", label: "Appearance", icon: <LuPalette size={16} /> },
  { id: "notifications", label: "Notifications", icon: <LuBell size={16} /> },
  { id: "shared", label: "Shared brain", icon: <LuShare size={16} /> },
  { id: "tags", label: "Tags", icon: <LuTag size={16} /> },
  { id: "extension", label: "Extension", icon: <LuPuzzle size={16} /> },
  { id: "data", label: "Data", icon: <LuDatabase size={16} /> },
  { id: "plan", label: "Plan", icon: <LuCreditCard size={16} /> },
];

/** `notify` sends a not-built-yet section to the announcements toggle. */
const PANES: Record<SettingsSection, (notify: () => void) => ReactNode> = {
  account: () => <AccountPane />,
  appearance: () => <AppearanceSettings />,
  notifications: () => <EmailSettings />,
  shared: () => <SharingSettings />,
  tags: () => <TagSettings />,
  extension: () => <ExtensionSettings />,
  data: (notify) => <DataSettings onNotify={notify} />,
  plan: () => <PlanSettings />,
};

interface SettingsDialogProps {
  open: boolean;
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  onClose: () => void;
}

/**
 * Settings as an overlay: the dashboard stays mounted behind it, so closing
 * returns you to exactly the scroll position and filter you left.
 */
export const SettingsDialog = ({
  open,
  section,
  onSectionChange,
  onClose,
}: SettingsDialogProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Escape closes; the page behind must not scroll while the overlay is up.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  // Portalled to <body>: the trigger lives inside the fixed sidebar, which is
  // its own stacking context, so an in-place overlay renders *under* dashboard
  // content that sits later in the document.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-overlay backdrop-blur-sm animate-fadeIn"
        onClick={onClose}
        aria-hidden
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        tabIndex={-1}
        className={`relative flex w-full flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-float outline-none animate-scaleIn md:flex-row ${
          section === "plan"
            ? "h-[min(860px,92vh)] max-w-[1180px]"
            : "h-[min(680px,88vh)] max-w-[900px]"
        }`}
      >
        <nav className="shrink-0 border-b border-line bg-surface py-3 pl-3 pr-14 md:w-[216px] md:px-3 md:border-b-0 md:border-r md:py-6">
          <h2 className="hidden px-3 pb-4 font-display text-[22px] font-medium tracking-[-0.035em] text-fg md:block">
            Settings
          </h2>
          <div className="flex gap-1 overflow-x-auto scrollbar-hide md:flex-col">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSectionChange(item.id)}
                aria-current={section === item.id ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  section === item.id
                    ? "bg-tag text-tag-fg"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg"
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:px-8 md:py-7">
            <div
              className={`mx-auto ${section === "plan" ? "md:pt-4" : "max-w-[560px]"}`}
            >
            <SettingsErrorBoundary key={section}>
              {PANES[section](() => onSectionChange("notifications"))}
            </SettingsErrorBoundary>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="absolute right-3 top-3 rounded-[10px] p-2 text-fg-subtle transition-colors hover:bg-surface-hover hover:text-fg cursor-pointer"
        >
          <LuX size={16} />
        </button>
      </div>
    </div>,
    document.body,
  );
};
