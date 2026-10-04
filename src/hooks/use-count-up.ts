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
  const started = useRef(false);
  const frame = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (node === null) return;
    // Without an IntersectionObserver (or when disabled) animate immediately.
    if (!animateOnView || typeof IntersectionObserver === "undefined") {
      started.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !started.current) {
          started.current = true;
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, animateOnView]);

  useEffect(() => {
    if (!started.current || node === null) return;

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
    return () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    };
  }, [node, target, duration]);

  return { value, ref: setNode };
}
