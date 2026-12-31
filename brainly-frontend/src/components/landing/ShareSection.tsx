import { useState } from "react";
import type { ReactNode } from "react";
import { GITHUB_URL } from "./assets";

const SCOPES = [
  { label: "Everything", hint: "Your whole library", note: "Everything you’ve saved, including anything you save later." },
  { label: "A collection", hint: "Reading List", note: "Anything you later add to this collection will appear here too." },
  { label: "A tag", hint: "design", note: "Anything you later add to this tag will appear here too." },
  { label: "Specific items", hint: "Pick them by hand", note: "Only the items you picked. Saving more later won’t change the link." },
];

export const ShareSection = () => (
  <section id="privacy" className="lp-privacy">
    <div className="lp-wide">
      <svg className="lp-tab" aria-hidden="true" width="330" height="58" viewBox="0 0 330 58">
        <path d="M0 58V34Q0 0 34 0H214C240 0 250 11 263 28C276 46 288 58 316 58Z" fill="#0D0E2B" />
      </svg>
      <div className="lp-privacy-panel">
        <div className="lp-privacy-grid">
          <div>
            <h2 className="lp-h2 lp-balance">Share a slice. Keep the rest.</h2>
            <p className="lp-lede">
              Your library is private until you make a link. You choose exactly what it shows, and you can switch it off
              any time.
            </p>
            <div className="lp-points">
              <Point
                title="Read-only for visitors"
                text="People can look, not change."
                icon={
                  <>
                    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                }
              />
              <Point
                title="Revoke in one click"
                text="Dead links stay dead for good."
                icon={<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0" />}
              />
              <Point
                title="Open source"
                text={
                  <>
                    Read the code on <a href={GITHUB_URL}>GitHub</a>.
                  </>
                }
                icon={<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" />}
              />
              <Point
                title="Light and dark"
                text="Follows your system theme."
                icon={<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />}
              />
            </div>
          </div>
          <SharePreview />
        </div>
      </div>
    </div>
  </section>
);

const Point = ({ title, text, icon }: { title: string; text: ReactNode; icon: ReactNode }) => (
  <div>
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#A9A8FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon}
    </svg>
    <h3>{title}</h3>
    <p>{text}</p>
  </div>
);

/** A try-it copy of the share dialog. The link in it is not a real one. */
const SharePreview = () => {
  const [scope, setScope] = useState(SCOPES[0]);
  const [live, setLive] = useState(true);

  return (
    <div className="lp-share">
      <h3>What do you want to share?</h3>
      <div className="lp-scopes">
        {SCOPES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={option === scope}
            onClick={() => {
              setScope(option);
              setLive(true);
            }}
          >
            <span className="lp-scope-label">{option.label}</span>
            <span className="lp-scope-hint">{option.hint}</span>
          </button>
        ))}
      </div>
      <p className="lp-scope-note">{scope.note}</p>
      <div className={`lp-share-link${live ? "" : " lp-share-revoked"}`}>
        <span className="lp-share-url">brainexpo.me/share/8f3ca41d</span>
        <span className="lp-share-status">{live ? "Active" : "Revoked"}</span>
      </div>
      <button type="button" className="lp-btn lp-navy" onClick={() => setLive(!live)}>
        {live ? "Revoke this link" : "Make a new link"}
      </button>
    </div>
  );
};
