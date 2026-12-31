import { DASHBOARD } from "./assets";

const FAQS = [
  {
    question: "What is Brain Expo?",
    answer:
      "A personal library for the web. Save videos, tweets, podcasts, PDFs, notes and links in one place, then find them again by search, tag or collection.",
  },
  {
    question: "Is it really free?",
    answer: "Yes. The free plan includes 50 saves and the weekly digest email, with no credit card.",
  },
  {
    question: "Do I need the Chrome extension?",
    answer: "No. You can paste any link into the app. The extension makes it one click, and it comes with Premium.",
  },
  {
    question: "Who can see what I save?",
    answer: "Only you, until you create a share link. A link shows just what you picked, and you can revoke it any time.",
  },
  {
    question: "Can I change or stop the weekly email?",
    answer: "Yes. Choose the day and time, turn sections on or off, or unsubscribe in one click.",
  },
];

export const Faq = () => (
  <section id="faq" className="lp-faq">
    <div className="lp-wrap lp-faq-grid">
      <div className="lp-faq-intro">
        <h2 className="lp-h2">Good to know</h2>
        <p>Short answers here. The long version is on the blog.</p>
        {/* TODO: add an href once the blog post exists. Until then it goes nowhere. */}
        <a className="lp-story lp-lift">
          <span className="lp-story-title lp-g">
            What <span className="lp-orange">Brain Expo</span> does,
            <br />
            and how it helps
          </span>
          <span className="lp-story-link">Read the story →</span>
          <span className="lp-shot-frame" aria-hidden="true">
            <img src={DASHBOARD} alt="" />
          </span>
        </a>
      </div>

      <div className="lp-faqs">
        {FAQS.map(({ question, answer }, i) => (
          <details key={question} open={i === 0}>
            <summary>
              {question}
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#403DE0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7l5 5 5-5" />
              </svg>
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </div>
  </section>
);
