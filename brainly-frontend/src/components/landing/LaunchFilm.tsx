import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";

const FILM_SRC = "/landing/brain-expo-launch-film-30s.mp4";

/**
 * The launch film, between the product statement and the type filter.
 *
 * It plays muted while on screen and pauses once scrolled away; the native
 * controls let the visitor turn the sound on. Reduced motion leaves it paused
 * until they press play.
 */
export function LaunchFilm() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion() ?? false;
  const inView = useInView(videoRef, { amount: 0.5 });
  // Set when the visitor pauses, so scrolling back does not restart the film.
  const pausedByViewer = useRef(false);
  const pausedByScroll = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (inView) {
      if (reduce || pausedByViewer.current) return;
      // Rejects if the browser blocks autoplay; the controls still work.
      video.play().catch(() => {});
    } else if (!video.paused) {
      pausedByScroll.current = true;
      video.pause();
    }
  }, [inView, reduce]);

  return (
    // `tour` is the anchor the header and footer links point to.
    <section
      id="tour"
      className="scroll-mt-24 border-y border-[#CBD5E1] bg-[#F8FAFC] px-4 py-16 sm:px-6 sm:py-24"
      aria-label="Brain Expo launch film"
    >
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-[#CBD5E1] bg-[#0F172A] shadow-[0_32px_64px_-32px_rgba(37,99,235,0.35)]">
        <video
          ref={videoRef}
          className="block aspect-video w-full"
          src={FILM_SRC}
          controls
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => {
            pausedByViewer.current = false;
          }}
          onPause={() => {
            if (!pausedByScroll.current) pausedByViewer.current = true;
            pausedByScroll.current = false;
          }}
        />
      </div>
    </section>
  );
}
