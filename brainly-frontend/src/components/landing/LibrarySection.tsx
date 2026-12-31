import { useRef, useState } from "react";
import { DASHBOARD, LOGO } from "./assets";
import { clamp01, useScrollPaint } from "./useScrollPaint";

/** The coordinate space the boxes below were measured in. */
const SHOT_WIDTH = 1672;
const SHOT_HEIGHT = 941;

type Box = [left: number, top: number, right: number, bottom: number];

/** Where each type's card sits in the dashboard screenshot. */
const TYPES: { label: string; box: Box | null }[] = [
  { label: "All", box: null },
  { label: "Articles", box: [336, 190, 653, 572] },
  { label: "Videos", box: [675, 190, 978, 572] },
  { label: "Podcasts", box: [1000, 190, 1281, 572] },
  { label: "PDFs", box: [1307, 190, 1628, 572] },
  { label: "Tweets", box: [336, 591, 652, 922] },
  { label: "Notes", box: [673, 591, 972, 922] },
  { label: "Links", box: [992, 591, 1287, 922] },
];

/** With "All" picked the spotlight fades out over the whole card grid. */
const WHOLE_GRID: Box = [300, 0, 1672, 941];

const percent = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;

export function LibrarySection() {
  const [picked, setPicked] = useState(TYPES[0]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // The dashboard tips up from lying flat as it scrolls into view.
  useScrollPaint((vh, still) => {
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    const t = still ? 0 : clamp01((wrap.getBoundingClientRect().top - vh * 0.08) / (vh * 0.72));
    card.style.transform = `translateY(${Math.round(46 * t)}px) rotateX(${(30 * t).toFixed(2)}deg) scale(${(1 - 0.2 * t).toFixed(4)})`;
  });

  const pick = (type: (typeof TYPES)[number]) => {
    setPicked(type);
    // On a phone the screenshot scrolls sideways, so bring the card into view.
    const scroller = scrollRef.current;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({
      left: type.box ? (type.box[0] / SHOT_WIDTH) * scroller.scrollWidth - 20 : 0,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  const [left, top, right, bottom] = picked.box ?? WHOLE_GRID;

  return (
    <section id="library" className="lp-library">
      <div className="lp-library-head">
        <span className="lp-kicker">
          <img src={LOGO} alt="" />
          Your library
        </span>
        <h2 className="lp-h2 lp-balance">One home for everything you find online</h2>
        <p className="lp-lede">
          No more digging through YouTube, X, Chrome and Downloads. Pick a type to see where it lands.
        </p>
      </div>

      <div className="lp-library-stage">
        <div className="lp-library-glow lp-flute" aria-hidden="true" />
        <div className="lp-types" role="group" aria-label="Show saved items by type">
          {TYPES.map((type) => (
            <button key={type.label} type="button" aria-pressed={type === picked} onClick={() => pick(type)}>
              {type.label}
            </button>
          ))}
        </div>

        <div ref={wrapRef} className="lp-dash-wrap">
          <div ref={cardRef} className="lp-dash-card">
            <div ref={scrollRef} className="lp-dash-scroll">
              <div className="lp-dash">
                <img
                  src={DASHBOARD}
                  width={3344}
                  height={1882}
                  alt="The Brain Expo dashboard: a sidebar of collections and tags beside a grid of saved articles, videos, podcasts, PDFs, tweets, notes and links"
                />
                <div
                  className="lp-spot"
                  aria-hidden="true"
                  style={{
                    left: percent(left, SHOT_WIDTH),
                    top: percent(top, SHOT_HEIGHT),
                    width: percent(right - left, SHOT_WIDTH),
                    height: percent(bottom - top, SHOT_HEIGHT),
                    opacity: picked.box ? 1 : 0,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
