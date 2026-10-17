import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCountUp } from "@/hooks/use-count-up";
/** Installs a controllable matchMedia so reduced-motion can be toggled. */
function stubMatchMedia(reduced: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduce") ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  return listeners;
}

const originalRaf = globalThis.requestAnimationFrame;
const originalCaf = globalThis.cancelAnimationFrame;

afterEach(() => {
  globalThis.requestAnimationFrame = originalRaf;
  globalThis.cancelAnimationFrame = originalCaf;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useCountUp", () => {
  it("stays at zero until the node is observed", () => {
    stubMatchMedia(false);
    const { result } = renderHook(() => useCountUp(100));
    expect(result.current.value).toBe(0);
  });

  it("animates once the element enters the viewport (IntersectionObserver path)", () => {
    // Regression: the original hook flipped a ref when the observer fired —
    // refs trigger no re-render, so the animation effect never re-ran and the
    // number stayed 0 forever in real browsers (jsdom lacks the API, which is
    // why every test above with animateOnView=false never exercised it).
    stubMatchMedia(false);

    let observedCallback: IntersectionObserverCallback | null = null;
    class FakeIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observedCallback = callback;
      }
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
      /** Fire the "element is in view" signal the way a real observer would. */
      triggerIsIntersecting(): void {
        observedCallback?.(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);

    const frames: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;

    const { result } = renderHook(() => useCountUp(80, { duration: 100 }));
    act(() => result.current.ref(document.createElement("div")));

    // Value must still be 0 before the observer fires.
    expect(result.current.value).toBe(0);

    act(() => {
      // Bubble the "in view" signal the way a real IntersectionObserver would.
      observedCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    const base = performance.now();
    act(() => {
      for (let step = 0; step <= 100; step += 20) frames.shift()?.(base + step);
    });
    expect(result.current.value).toBe(80);
  });

  it("jumps straight to the target when motion is reduced", () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useCountUp(250, { duration: 1000 }));
    act(() => result.current.ref(document.createElement("div")));
    expect(result.current.value).toBe(250);
  });

  it("jumps straight to the target when duration is zero", () => {
    stubMatchMotionFallback();
    const { result } = renderHook(() => useCountUp(80, { duration: 0 }));
    act(() => result.current.ref(document.createElement("div")));
    expect(result.current.value).toBe(80);
  });

  it("animates to the target when not animating on view", async () => {
    stubMatchMedia(false);
    // Drive rAF manually so the test does not depend on wall-clock timing.
    const frames: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;

    const { result } = renderHook(() => useCountUp(100, { animateOnView: false, duration: 100 }));
    act(() => result.current.ref(document.createElement("div")));

    // rAF timestamps are monotonic from scheduling time, so drive them forward
    // from the current clock rather than from zero.
    const base = performance.now();
    act(() => frames.shift()?.(base + 50));
    const mid = result.current.value;
    expect(mid).toBeGreaterThanOrEqual(0);
    expect(mid).toBeLessThan(100);

    // Run frames to completion.
    act(() => {
      for (let step = 100; step <= 200; step += 20) frames.shift()?.(base + step);
    });
    expect(result.current.value).toBe(100);
  });

  it("never produces a negative value on a non-monotonic timestamp", () => {
    stubMatchMedia(false);
    const frames: FrameRequestCallback[] = [];
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;

    const { result } = renderHook(() => useCountUp(100, { animateOnView: false, duration: 100 }));
    act(() => result.current.ref(document.createElement("div")));

    // A timestamp *before* the recorded start must clamp to zero, not go negative.
    act(() => frames.shift()?.(performance.now() - 500));
    expect(result.current.value).toBeGreaterThanOrEqual(0);
  });
});

/** jsdom default (no reduce) for the duration-zero case. */
function stubMatchMotionFallback() {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
