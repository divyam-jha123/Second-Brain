import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CARD_PODCAST, CARD_POST, LOGO } from "./assets";

const WIRE = "M196 58V34Q196 16 214 16H582Q600 16 600 34V58M600 58V34Q600 16 618 16H986Q1004 16 1004 34V58";

export const HowItWorks = () => (
  <section id="how" className="lp-how">
    <div className="lp-wrap">
      <div className="lp-how-head">
        <h2 className="lp-h2 lp-balance">Save now. Forget about it. Find it anyway.</h2>
        <p className="lp-lede">You don’t need a filing system. You need one click and one word you half remember.</p>
      </div>

      <svg className="lp-wire" aria-hidden="true" viewBox="0 0 1200 58" fill="none">
        <path d={WIRE} stroke="#D5D6EA" strokeWidth="2" />
        <path className="lp-wire-flow" d={WIRE} stroke="#5B59F2" strokeWidth="2.5" strokeDasharray="70 170" strokeLinecap="round" />
      </svg>

      <div className="lp-steps">
        <Step
          title="Save it from any tab"
          text="Click the Chrome extension and the page is in your library. Or paste a link straight into the app."
        >
          <SaveCard />
        </Step>
        <Step
          stacked
          title="Sort it, or don’t"
          text="Add a tag or a collection when you feel like it. Everything else waits in your Inbox."
        >
          <SortCards />
        </Step>
        <Step title="Find it from one word" text="Press ⌘K and type what you remember. Search covers titles, links and tags.">
          <SearchCard />
        </Step>
      </div>
    </div>
  </section>
);

const Step = ({ title, text, stacked = false, children }: { title: string; text: string; stacked?: boolean; children: ReactNode }) => (
  <article className="lp-step">
    <div className={`lp-step-art lp-lift${stacked ? " lp-step-stack" : ""}`}>{children}</div>
    <div>
      <h3>{title}</h3>
      <p className="lp-step-text">{text}</p>
    </div>
  </article>
);

/** A working-looking copy of the extension popup. It saves nothing. */
const SaveCard = () => {
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = () => {
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="lp-mini lp-mini-save">
      <div className="lp-row">
        <span className="lp-mark lp-g">
          <img src={LOGO} alt="" />
          Brain Expo
        </span>
        <span className="lp-note">This tab</span>
      </div>
      <p className="lp-field-label">Title</p>
      <div className="lp-field">How indie founders ship consistently</div>
      <p className="lp-field-label">Link</p>
      <div className="lp-field lp-field-muted">indiehackersjournal.example/67</div>
      <button type="button" className="lp-btn lp-pri" onClick={save}>
        {saved ? "Saved to Brain Expo!" : "Save to Brain Expo"}
      </button>
    </div>
  );
};

const SortCards = () => (
  <>
    <div className="lp-bar">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#403DE0" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 3h5L16 13h5" />
      </svg>
      <span className="lp-grow">Inbox</span>
      <span className="lp-count">8</span>
    </div>
    <div className="lp-mini lp-mini-item">
      <div className="lp-mini-item-head">
        <img className="lp-thumb lp-thumb-lg" src={CARD_PODCAST} alt="" />
        <div className="lp-min0">
          <p className="lp-mini-item-title lp-g">How indie founders ship consistently</p>
          <p className="lp-note">Podcast · 2d ago</p>
        </div>
      </div>
      <div className="lp-tags">
        <span className="lp-tag">growth</span>
        <span className="lp-tag">ideas</span>
        <span className="lp-tag lp-tag-add">+ Add tag</span>
      </div>
    </div>
    <div className="lp-bar">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#403DE0" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h6l2 2.5h10V19H3z" />
      </svg>
      <span className="lp-grow">Reading List</span>
    </div>
  </>
);

const SearchCard = () => (
  <div className="lp-mini lp-mini-search">
    <div className="lp-search-bar">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#62637C" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </svg>
      <span className="lp-grow">founders</span>
      <span className="lp-kbd">⌘K</span>
    </div>
    <div className="lp-results">
      <div className="lp-result lp-result-on">
        <img className="lp-thumb" src={CARD_PODCAST} alt="" />
        <div className="lp-min0">
          <p className="lp-result-title">
            How indie <mark>founders</mark> ship consistently
          </p>
          <p className="lp-result-meta">Podcast · growth</p>
        </div>
      </div>
      <div className="lp-result">
        <img className="lp-thumb" src={CARD_POST} alt="" />
        <div className="lp-min0">
          <p className="lp-result-title">
            What <mark>founders</mark> get wrong about pricing
          </p>
          <p className="lp-result-meta">Tweet · product</p>
        </div>
      </div>
    </div>
  </div>
);
