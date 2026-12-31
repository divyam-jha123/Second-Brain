import type { IconType } from "react-icons";
import { FaFileLines, FaLink, FaLinkedin, FaPodcast, FaXTwitter, FaYoutube } from "react-icons/fa6";

type Brand = { Icon: IconType; color: string };

const YOUTUBE: Brand = { Icon: FaYoutube, color: "#E0202B" };
const X: Brand = { Icon: FaXTwitter, color: "#12133F" };
const LINKEDIN: Brand = { Icon: FaLinkedin, color: "#0A66C2" };
const PODCAST: Brand = { Icon: FaPodcast, color: "#7C3AED" };
const DOC: Brand = { Icon: FaFileLines, color: "#C2490B" };
const LINK: Brand = { Icon: FaLink, color: "#0873A8" };

type LaneItem = {
  brand: Brand;
  title: string;
  source: string;
  text: string;
  /** The loose logo tile under the card, and how far in it sits. */
  logo: Brand;
  logoOffset: number;
};

const LEFT: LaneItem[] = [
  { brand: YOUTUBE, title: "Rust Crash Course for Beginners", source: "youtube.com", text: "A friendly, hands-on intro to Rust programming.", logo: X, logoOffset: 236 },
  { brand: X, title: "@alexchen_dev", source: "x.com", text: "The best products solve a real problem so well that the solution feels obvious.", logo: PODCAST, logoOffset: 40 },
  { brand: PODCAST, title: "How indie founders ship", source: "Indie Hackers Journal", text: "Great insights on focus, shipping, and sustainable growth.", logo: LINKEDIN, logoOffset: 220 },
  { brand: DOC, title: "Design systems that scale.pdf", source: "design-systems.io", text: "A practical guide for building design systems in large teams.", logo: YOUTUBE, logoOffset: 90 },
];

const RIGHT: LaneItem[] = [
  { brand: LINKEDIN, title: "Hiring your first engineer", source: "linkedin.com", text: "What to look for before you have a team to help you look.", logo: YOUTUBE, logoOffset: 60 },
  { brand: LINK, title: "Cube, next-gen analytics", source: "cube.dev", text: "Real-time product analytics built for speed and clarity.", logo: DOC, logoOffset: 200 },
  { brand: YOUTUBE, title: "System design in one hour", source: "youtube.com", text: "Caching, queues and databases, drawn on one board.", logo: X, logoOffset: 30 },
  { brand: DOC, title: "The future of clean energy", source: "cleanenergy.org", text: "Exploring emerging technologies shaping a sustainable tomorrow.", logo: PODCAST, logoOffset: 190 },
];

/** Share, collection, tag and note: the row of icons on every card. */
const ACTION_PATHS = [
  "M12 15V4M8 7.5L12 3.5l4 4M5 12v7.5h14V12",
  "M3 6h6l2 2.5h10V19H3z",
  "M3.5 4h8l9 9-7.5 7.5-9.5-9.5zM8 8.5h.01",
  "M5 3.5h14v17H5zM8.5 8.5h7M8.5 12.5h7M8.5 16.5h4",
];
// The collection and tag glyphs are drawn with square line ends.
const ROUND_CAPS = [true, false, false, true];

/** The saved items drifting up either side of the headline. Decorative. */
export const HeroLanes = () => (
  <div className="lp-lanes" aria-hidden="true">
    <Lane side="left" items={LEFT} />
    <Lane side="right" items={RIGHT} />
  </div>
);

const Lane = ({ side, items }: { side: "left" | "right"; items: LaneItem[] }) => (
  <div className={`lp-lane lp-lane-${side}`}>
    <div className="lp-lane-track">
      {/* Twice over, so the loop at -50% is seamless. */}
      {[...items, ...items].map((item, i) => (
        <LaneCard key={i} item={item} />
      ))}
    </div>
  </div>
);

const LaneCard = ({ item }: { item: LaneItem }) => (
  <div className="lp-lane-item">
    <div className="lp-lane-card">
      <div className="lp-lane-head">
        <span className="lp-lane-icon" style={{ color: item.brand.color }}>
          <item.brand.Icon size={20} />
        </span>
        <span className="lp-lane-title">
          <b>{item.title}</b>
          <span>{item.source}</span>
        </span>
      </div>
      <p className="lp-lane-text">{item.text}</p>
      <div className="lp-lane-actions">
        {ACTION_PATHS.map((d, i) => (
          <svg key={d} width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap={ROUND_CAPS[i] ? "round" : undefined} strokeLinejoin="round">
            <path d={d} />
          </svg>
        ))}
      </div>
    </div>
    <span className="lp-lane-logo" style={{ marginLeft: item.logoOffset, color: item.logo.color }}>
      <item.logo.Icon size={29} />
    </span>
  </div>
);
