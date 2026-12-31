import { useRef } from "react";
import { Link } from "react-router-dom";
import { CARD_PODCAST, CARD_POST, CARD_PROFILE, CARD_VIDEO } from "./assets";
import { clamp01, useScrollPaint } from "./useScrollPaint";

/** Back to front. `pace` staggers how late each card finishes rising. */
const CARDS = [
  { src: CARD_VIDEO, angle: -24, pace: 1.25, front: false },
  { src: CARD_PROFILE, angle: 24, pace: 1.1, front: false },
  { src: CARD_POST, angle: -8, pace: 1, front: true },
  { src: CARD_PODCAST, angle: 8, pace: 0.85, front: true },
];

export function ClosingCTA() {
  const panelRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const blurRef = useRef<HTMLDivElement>(null);

  // The cards rise out of the folder on scroll. Each one is drawn twice, sharp
  // above the pocket and blurred behind its glass, and both copies move as one.
  useScrollPaint((vh, still) => {
    const panel = panelRef.current;
    if (!panel) return;
    const k = still ? 0 : clamp01((panel.getBoundingClientRect().top - vh * 0.22) / (vh * 0.6));
    CARDS.forEach(({ angle, pace }, i) => {
      const transform = `rotate(${angle}deg) translateY(${Math.round(230 * clamp01(k * pace))}px)`;
      for (const layer of [cardsRef.current, blurRef.current]) {
        const card = layer?.children[i];
        if (card instanceof HTMLElement) card.style.transform = transform;
      }
    });
  });

  return (
    <section className="lp-closing">
      <div ref={panelRef} className="lp-closing-panel lp-flute">
        <div className="lp-closing-copy">
          <h2>Give your tabs somewhere to go</h2>
          <p>Your first 50 saves are free. No credit card needed.</p>
          <Link className="lp-btn" to="/sign-up">
            Start for free
          </Link>
        </div>

        <div className="lp-closing-art">
          <div className="lp-folder" role="img" aria-label="The Brain Expo folder with a video, a post, a podcast and a profile inside">
            <div ref={cardsRef}>
              {CARDS.map(({ src, front }) => (
                <img key={src} className={`lp-folder-card${front ? " lp-folder-card-front" : ""}`} src={src} alt="" />
              ))}
            </div>
            <div className="lp-folder-pocket">
              <div className="lp-folder-glass">
                <div ref={blurRef} className="lp-folder-blur">
                  {CARDS.map(({ src }) => (
                    <img key={src} className="lp-folder-card" src={src} alt="" />
                  ))}
                </div>
                <div className="lp-folder-tint" />
              </div>
              <svg className="lp-folder-edge" width="560" height="300" viewBox="0 0 560 300" fill="none" aria-hidden="true">
                <path
                  d="M1.5 46Q1.5 1.5 46 1.5H178C203 1.5 214 9 228 26C242 43 254 51.5 279 51.5H514Q558.5 51.5 558.5 96V300M1.5 46V300"
                  stroke="#fff"
                  strokeOpacity=".85"
                  strokeWidth="3"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
