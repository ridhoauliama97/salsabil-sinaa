import { lazy, Suspense } from "react";

import { cn } from "@/lib/utils";

export const LOGO_SRC = "/logo.jpg";

/**
 * Uploaded variant of the mark, code-split so `content-api` (and react-query)
 * stay off the critical path — see the module itself for the reasoning.
 */
const UploadedLogo = lazy(() =>
  import("@/components/shared/uploaded-logo").then((module) => ({
    default: module.UploadedLogo,
  })),
);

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
 * owner uploads theirs — and as the first paint while the uploaded one is
 * fetched, so nothing here blocks the initial render.
 */
export function Logo({ size = 40, className, markOnly = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="relative shrink-0" style={{ width: size, height: size }}>
        <img
          src={LOGO_SRC}
          alt=""
          width={size}
          height={size}
          className="h-full w-full rounded-md object-contain"
        />
        <Suspense fallback={null}>
          <UploadedLogo size={size} />
        </Suspense>
      </span>
      {!markOnly ? (
        <span className="hidden text-base font-extrabold tracking-tight text-primary sm:inline">
          Salsabil Sinaa
        </span>
      ) : null}
    </span>
  );
}
