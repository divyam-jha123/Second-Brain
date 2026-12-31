import { useEffectEvent, useLayoutEffect } from "react";

/** Above this height everything is already in view, so nothing scrubs. */
const TALL_VIEWPORT = 1400;

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Scroll-linked styling, written straight to the DOM so scrolling never
 * re-renders. `paint` gets the viewport height, and `still` when it should draw
 * the resting state: reduced motion, or a very tall viewport.
 */
export function useScrollPaint(paint: (vh: number, still: boolean) => void) {
  const onPaint = useEffectEvent(paint);

  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const draw = () => {
      frame = 0;
      const tall = window.innerHeight > TALL_VIEWPORT;
      onPaint(Math.min(window.innerHeight, TALL_VIEWPORT), reduced.matches || tall);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", draw);
    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", draw);
      cancelAnimationFrame(frame);
    };
  }, []);
}
