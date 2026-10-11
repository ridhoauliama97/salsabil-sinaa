import { useEffect, useRef, useState } from "react";

interface CountUpOptions {
  /** Animation length in ms. */
  duration?: number;
  /** Start only once the element scrolls into view. */
  animateOnView?: boolean;
}

/** Honour the OS "reduce motion" setting (SPEC §7). */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Eased count-up used by the landing-page statistics (SPEC §3).
 *
 * Animates from 0 to `target` with `requestAnimationFrame`, starts on first
 * intersection, and jumps straight to the final value when the user prefers
 * reduced motion. Cleans up its frame and observer on unmount.
 */
export function useCountUp(
  target: number,
  options: CountUpOptions = {},
): {
  value: number;
  ref: (node: HTMLElement | null) => void;
} {
  const { duration = 1400, animateOnView = true } = options;

  const [value, setValue] = useState(0);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const frame = useRef<number | undefined>(undefined);

  // Single orchestration effect (SPEC polish): scheduling the animation from
  // inside one effect keeps the observer path and the immediate path in the
  // same effect flush. The earlier two-effect + `started` STATE split relying
  // on cross-effect setStarted rerenders silently broke inside act(), and the
  // old started-ref version never re-ran in browsers — both now merged here.
  useEffect(() => {
    if (node === null) return;
    let cancelled = false;
    let observer: IntersectionObserver | undefined;

    const begin = () => {
      if (cancelled) return;
      if (prefersReducedMotion() || duration <= 0) {
        setValue(target);
        return;
      }

      const start = performance.now();
      const tick = (now: number) => {
        // Clamp both ends: a non-monotonic timestamp must not produce a negative
        // or over-target value.
        const raw = (now - start) / duration;
        const progress = Math.max(0, Math.min(1, raw));
        // easeOutCubic keeps the last digits from crawling.
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(target * eased));
        if (progress < 1) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    };

    // Without an IntersectionObserver (or when disabled) animate immediately.
    if (!animateOnView || typeof IntersectionObserver === "undefined") {
      begin();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer?.disconnect();
            begin();
          }
        },
        { threshold: 0.2 },
      );
      observer.observe(node);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (frame.current !== undefined) {
        cancelAnimationFrame(frame.current);
        frame.current = undefined;
      }
    };
  }, [node, target, duration, animateOnView]);

  return { value, ref: setNode };
}
