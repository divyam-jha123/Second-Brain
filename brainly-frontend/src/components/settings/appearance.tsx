import { useTheme } from "../../theme/useTheme";
import type { ThemePreference } from "../../theme/themeContext";
import { Panel } from "./controls";
import { SettingsHeader } from "./primitives";
import { ThemeThumbnail } from "./ThemeThumbnail";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" },
];

export const AppearanceSettings = () => {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <SettingsHeader
        title="Appearance"
        description="Choose how Brain Expo looks on this device."
      />
      <Panel>
        {/* Sized by the pane, not the viewport: the settings nav eats into it. */}
        <div className="@container">
          <div className="flex flex-col gap-4 p-4 @lg:flex-row @lg:justify-between @lg:gap-6">
            <div>
              <p className="text-sm font-medium text-fg">Theme</p>
              <p className="mt-0.5 text-[13px] text-fg-muted">
                Auto matches your system
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Theme"
              className="grid grid-cols-3 gap-3 @lg:w-[336px] @lg:shrink-0 @lg:gap-4"
            >
              {OPTIONS.map((option) => (
                <label key={option.value} className="group cursor-pointer">
                  {/* Native radio: arrow keys and screen readers come free. */}
                  <input
                    type="radio"
                    name="theme"
                    value={option.value}
                    checked={theme === option.value}
                    onChange={() => setTheme(option.value)}
                    className="peer sr-only"
                  />
                  <span className="block aspect-[3/2] overflow-hidden rounded-[10px] ring-1 ring-line-strong transition-shadow peer-checked:ring-[3px] peer-checked:ring-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[5px] peer-focus-visible:outline-brand">
                    <ThemeThumbnail theme={option.value} />
                  </span>
                  <span className="mt-2 block text-center text-[13px] text-fg-muted transition-colors group-hover:text-fg peer-checked:font-semibold peer-checked:text-fg">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Panel>
    </>
  );
};
