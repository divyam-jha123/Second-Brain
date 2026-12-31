import { useState } from "react";
import { LOGO } from "./assets";
import { Check } from "./Check";

const DAYS = [
  { name: "Monday", short: "M" },
  { name: "Tuesday", short: "Tu" },
  { name: "Wednesday", short: "W" },
  { name: "Thursday", short: "Th" },
  { name: "Friday", short: "F" },
  { name: "Saturday", short: "Sa" },
  { name: "Sunday", short: "Su" },
];

const CONTENTS = [
  "What you saved this week",
  "A nudge for anything still untagged",
  "Recall questions about your own saves",
];

const SAVES = [
  { title: "Rust Crash Course for Beginners", meta: "youtube.com · Wednesday", dot: "#E5484D" },
  { title: "Building a personal AI workflow", meta: "example.com · Tuesday", dot: "#8587A3" },
];

/** The day picker only changes this preview; the real setting is in the app. */
export function WeeklyEmail() {
  const [day, setDay] = useState("Monday");

  return (
    <section id="weekly" className="lp-weekly">
      <div className="lp-wrap lp-weekly-grid">
        <div>
          <h2 className="lp-h2 lp-balance">Your saves come back to you</h2>
          <p className="lp-lede">
            Bookmarks only work if you go back. So once a week, Brain Expo emails you what you saved and asks if you
            still remember it.
          </p>
          <ul className="lp-checks">
            {CONTENTS.map((item) => (
              <li key={item}>
                <Check />
                {item}
              </li>
            ))}
          </ul>
          <p className="lp-day-label">
            Pick your day: <span>every {day}</span>
          </p>
          <div className="lp-days">
            {DAYS.map(({ name, short }) => (
              <button key={name} type="button" aria-label={name} aria-pressed={name === day} onClick={() => setDay(name)}>
                {short}
              </button>
            ))}
          </div>
        </div>

        <div className="lp-mail-stage lp-flute">
          <div className="lp-mail">
            <div className="lp-row">
              <span className="lp-mark lp-g">
                <img src={LOGO} alt="" />
                Brain Expo
              </span>
              <span className="lp-note">{day}, 9:00 am</span>
            </div>
            <h3>Your week, organized</h3>
            <p className="lp-mail-sub">You saved 6 things. Here’s what’s worth a second look.</p>
            <ul className="lp-mail-list">
              {SAVES.map((save) => (
                <li key={save.title}>
                  <span className="lp-dot" style={{ background: save.dot }} />
                  <span>
                    <b>{save.title}</b>
                    <br />
                    <span className="lp-note">{save.meta}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="lp-recall">
              <p className="lp-recall-kicker">Do you still remember</p>
              <p className="lp-recall-question lp-g">What keeps indie founders shipping?</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
