import { cn } from "@/lib/utils";

export const LOGO_SRC = "/logo.svg";

interface LogoProps {
  /** Pixel size for both dimensions — keeps layout shift at zero (SPEC §7). */
  size?: number;
  className?: string;
  /** Hide the wordmark and render the mark only. */
  markOnly?: boolean;
}

/**
 * School logo lockup.
 *
 * NOTE: the real school logo has not been supplied yet, so this renders a
 * temporary brand mark (`public/logo.svg`). Swap `LOGO_SRC` for the uploaded
 * asset (and the favicon) once it is available — no component changes needed.
 */
export function Logo({ size = 40, className, markOnly = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <img
        src={LOGO_SRC}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-md object-contain"
      />
      {!markOnly ? (
        <span className="hidden text-base font-extrabold tracking-tight text-primary sm:inline">
          Salsabil Sinaa
        </span>
      ) : null}
    </span>
  );
}
