import { cn } from "@/lib/utils";

interface IslamicPatternProps {
  className?: string;
  /** Opacity of the stroke, as a 0–1 fraction. Keep it subtle. */
  intensity?: number;
}

/**
 * Lightweight eight-point Islamic geometric motif, used as a background accent
 * on the hero and footer (SPEC §2).
 *
 * Rendered as inline SVG (not a background-image data URI) so it can inherit
 * `currentColor` and therefore adapt to light/dark mode and to inverted
 * surfaces. `aria-hidden` because it is purely decorative.
 */
export function IslamicPattern({ className, intensity = 0.12 }: IslamicPatternProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none absolute inset-0 h-full w-full text-current", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="pola-islami" width="48" height="48" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeOpacity={intensity} strokeWidth="1">
            <path d="M24 2 L46 24 L24 46 L2 24 Z" />
            <path d="M24 10 L38 24 L24 38 L10 24 Z" />
            <path
              d="M0 24 L24 0 M48 24 L24 48 M24 0 L48 24 M0 24 L24 48"
              strokeOpacity={intensity * 0.6}
            />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pola-islami)" />
    </svg>
  );
}
