import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CARD_PODCAST, CARD_VIDEO, DASHBOARD, FILM, FILM_POSTER, LOGO } from "./assets";
import { HeroLanes } from "./HeroLanes";
import { clamp01, useScrollPaint } from "./useScrollPaint";

/** Header, announcement banner, headline and launch film. */
export function Hero() {
  const [bannerOpen, setBannerOpen] = useState(true);
  const heroRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  // Size the headline block so the top of the film peeks above the fold,
  // whatever the viewport height. Dismissing the banner changes the sum.
  useLayoutEffect(() => {
    const fit = () => {
      const hero = heroRef.current;
      const top = topRef.current;
      const frame = frameRef.current;
      if (!hero || !top || !frame) return;
      const vh = window.innerHeight;
      const above = top.getBoundingClientRect().top - hero.getBoundingClientRect().top;
      const height = vh > 1400 ? 470 : Math.max(270, Math.round(vh - above - frame.offsetHeight * 0.1 - 6));
      top.style.minHeight = `${height}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [bannerOpen]);

  // The film lies back slightly and stands up as it scrolls into view.
  useScrollPaint((vh, still) => {
    const film = filmRef.current;
    const frame = frameRef.current;
    if (!film || !frame) return;
    const t = still ? 0 : clamp01((film.getBoundingClientRect().top - vh * 0.12) / (vh * 0.72));
    frame.style.transform = `rotateX(${(13 * t).toFixed(2)}deg) scale(${(1 - 0.05 * t).toFixed(4)})`;
  });

  return (
    <div ref={heroRef} className="lp-hero">
      <Header />
      {bannerOpen && <Banner onDismiss={() => setBannerOpen(false)} />}

      <div className="lp-panel">
        <div className="lp-panel-flutes" aria-hidden="true" />
        <HeroLanes />

        <div ref={topRef} id="top" className="lp-top">
          <h1 className="lp-h1">Get most out of everything you save</h1>
          <p className="lp-top-lede">
            Brain Expo brings your videos, tweets, podcasts, PDFs, and links into one library—helping you revisit what
            matters and make every save count.
          </p>
          <Link className="lp-btn lp-pri lp-top-cta" to="/sign-up">
            Start for free
          </Link>
        </div>

        <div ref={filmRef} className="lp-film" role="group" aria-label="Brain Expo launch film">
          <div ref={frameRef} className="lp-film-frame">
            <LaunchFilm />
          </div>
        </div>
      </div>
    </div>
  );
}

const Header = () => (
  <header className="lp-header">
    <div className="lp-header-main">
      <a href="#top" className="lp-brand lp-g">
        <img src={LOGO} alt="" />
        Brain Expo
      </a>
      <nav className="lp-links" aria-label="Main">
        <a href="#library">Library</a>
        <a href="#how">How it works</a>
        <a href="#weekly">Weekly email</a>
        <a href="#pricing">Pricing</a>
        <a href="#faq">FAQ</a>
      </nav>
    </div>
    <div className="lp-header-actions">
      <Link className="lp-login" to="/sign-in">
        Log in
      </Link>
      <Link className="lp-btn lp-navy" to="/sign-up">
        Start for free
      </Link>
    </div>
  </header>
);

const Banner = ({ onDismiss }: { onDismiss: () => void }) => (
  <section className="lp-banner" aria-label="Introducing Brain Expo">
    <div className="lp-banner-copy">
      <span className="lp-banner-new">NEW</span>
      <p className="lp-banner-title lp-g">
        Meet <span className="lp-orange">Brain Expo</span>, your second brain for the web
      </p>
      <p className="lp-banner-text">
        Save it once. Find it when it matters. &nbsp;<a href="#how">Learn more →</a>
      </p>
    </div>
    <div className="lp-banner-art" aria-hidden="true">
      <div className="lp-shot-frame">
        <img src={DASHBOARD} alt="" />
      </div>
      <img className="lp-banner-card lp-banner-podcast" src={CARD_PODCAST} alt="" />
      <img className="lp-banner-card lp-banner-video" src={CARD_VIDEO} alt="" />
    </div>
    <button type="button" className="lp-banner-close" aria-label="Dismiss" onClick={onDismiss}>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 3l12 12M15 3L3 15" />
      </svg>
    </button>
  </section>
);

/** Loops silently; the button restarts it from the top with sound. */
const LaunchFilm = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const video = videoRef.current;
      if (!video) return;
      if (reduced.matches) video.pause();
      // Rejects if the browser blocks autoplay; the poster stays up.
      else video.play()?.catch(() => {});
    };
    sync();
    reduced.addEventListener("change", sync);
    return () => reduced.removeEventListener("change", sync);
  }, []);

  const toggleSound = () => {
    const video = videoRef.current;
    const on = !sound;
    if (video) {
      video.muted = !on;
      if (on) {
        video.currentTime = 0;
        video.play()?.catch(() => {});
      }
    }
    setSound(on);
  };

  return (
    <div className="lp-film-screen">
      <video ref={videoRef} src={FILM} poster={FILM_POSTER} muted={!sound} loop playsInline preload="metadata" aria-label="30 second Brain Expo launch film" />
      <button type="button" className="lp-btn lp-sound" aria-label={sound ? "Mute" : "Play with sound"} onClick={toggleSound}>
        <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 7v4h3L10 14.5v-11L5.5 7z" />
          <path d="M12.5 6.5a3.5 3.5 0 0 1 0 5M14.5 4.5a6.5 6.5 0 0 1 0 9" />
        </svg>
        {sound ? "Mute" : "Play with sound"}
      </button>
    </div>
  );
};
