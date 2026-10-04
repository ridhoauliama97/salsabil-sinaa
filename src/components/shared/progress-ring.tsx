import { cn } from "@/lib/utils";

interface ProgressRingProps {
  /** Completed juz out of 30. */
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  label?: string;
  /** Small line under the value, e.g. "12 dari 30 juz". */
  caption?: string;
  className?: string;
}

/**
 * Circular progress indicator for hafalan targets (SPEC §2, §5.6).
 *
 * Uses SVG `stroke-dasharray` so no chart library is pulled into the bundle, and
 * exposes the value to screen readers via `role="progressbar"`.
 */
export function ProgressRing({
  value,
  max = 30,
  size = 96,
  thickness = 8,
  label,
  caption,
  className,
}: ProgressRingProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / safeMax);
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label ?? "Progres hafalan"}
        className="relative shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={thickness}
            className="stroke-muted"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums">
          {percent}%
        </span>
      </div>
      {caption ? <p className="text-xs text-muted-foreground">{caption}</p> : null}
    </div>
  );
}
