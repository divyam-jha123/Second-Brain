import { useId } from "react";
import type { ResolvedTheme, ThemePreference } from "../../theme/themeContext";

/**
 * Fixed colours on purpose: each thumbnail previews its own theme, so it must
 * not follow the semantic tokens of whichever theme is on screen.
 */
const SCENES: Record<
  ResolvedTheme,
  {
    sky: [string, string];
    waves: [string, string, string];
    menu: string;
    highlight: string;
    window: string;
    titlebar: string;
    edge: string;
  }
> = {
  light: {
    sky: ["#eceaff", "#a9b4ff"],
    waves: ["#c9c8ff", "#8f92fb", "#6563f7"],
    menu: "#ffffff",
    highlight: "#403de0",
    window: "#ffffff",
    titlebar: "#f1f1fb",
    edge: "#cfcfec",
  },
  dark: {
    sky: ["#2b2a86", "#0d0e2b"],
    waves: ["#3a37c4", "#25248a", "#14154a"],
    menu: "#1c1e52",
    highlight: "#6f6df8",
    window: "#090a1f",
    titlebar: "#11123a",
    edge: "#3a3c80",
  },
};

const Scene = ({ theme }: { theme: ResolvedTheme }) => {
  const skyId = useId();
  const scene = SCENES[theme];

  return (
    <svg viewBox="0 0 108 72" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={scene.sky[0]} />
          <stop offset="1" stopColor={scene.sky[1]} />
        </linearGradient>
      </defs>

      <rect width="108" height="72" fill={`url(#${skyId})`} />
      <path d="M0 50C34 46 62 24 76 0h32v72H0Z" fill={scene.waves[0]} opacity="0.7" />
      <path d="M0 62C42 56 78 36 94 0h14v72H0Z" fill={scene.waves[1]} opacity="0.75" />
      <path d="M0 72C48 68 88 50 108 14v58Z" fill={scene.waves[2]} opacity="0.85" />

      {/* Open menu with its first item highlighted */}
      <circle cx="8" cy="7" r="2.5" fill={scene.menu} />
      <rect x="4" y="12" width="59" height="21" rx="4" fill={scene.menu} opacity="0.8" />
      <rect x="7" y="15" width="53" height="8" rx="2" fill={scene.highlight} />

      {/* Window running off the bottom-right corner */}
      <rect x="26.5" y="39.5" width="100" height="60" rx="8" fill={scene.window} stroke={scene.edge} />
      <path d="M27 58V47.5a7.5 7.5 0 0 1 7.5-7.5H108v18Z" fill={scene.titlebar} />
      <circle cx="40" cy="49" r="4" fill="#ed6a5e" />
      <circle cx="53" cy="49" r="4" fill="#f5bf4f" />
      <circle cx="66" cy="49" r="4" fill="#61c554" />
    </svg>
  );
};

/** Miniature desktop for a theme; "system" shows light and dark side by side. */
export const ThemeThumbnail = ({ theme }: { theme: ThemePreference }) => {
  if (theme !== "system") return <Scene theme={theme} />;

  return (
    <span className="flex h-full w-full">
      {(["light", "dark"] as const).map((half) => (
        <span key={half} className="block h-full w-1/2 overflow-hidden">
          <span className="block h-full w-[200%]">
            <Scene theme={half} />
          </span>
        </span>
      ))}
    </span>
  );
};
