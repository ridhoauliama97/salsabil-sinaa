import { useSchoolSettings } from "@/lib/content-api";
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
 * The real logo is uploaded in Pengaturan (`school_settings.logo_url`, public
 * `branding` bucket). `public/logo.svg` stays as the fallback mark until the
 * owner uploads theirs.
 */
export function Logo({ size = 40, className, markOnly = false }: LogoProps) {
  const { data } = useSchoolSettings();
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <img
        src={data?.logoUrl || LOGO_SRC}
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
