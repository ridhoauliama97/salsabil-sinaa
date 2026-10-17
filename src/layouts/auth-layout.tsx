import { useEffect } from "react";
import { Link, Outlet } from "react-router-dom";

import { IslamicPattern } from "@/components/shared/islamic-pattern";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { loadArabicFont } from "@/lib/fonts";
import { SITE } from "@/lib/site";

/**
 * Centred, split-screen shell for login / forgot / reset password (SPEC §3).
 * The brand panel is hidden on small screens so the form owns the viewport.
 */
export function AuthLayout() {
  // The brand panel renders the Bismillah; the Arabic subset loads only for
  // routes that use this layout (SPEC §7).
  useEffect(() => {
    void loadArabicFont();
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col lg:grid lg:grid-cols-2">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Lewati ke konten utama
      </a>

      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <main id="konten-utama" className="flex items-center justify-center px-4 py-16" tabIndex={-1}>
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 inline-flex rounded-md" aria-label="Kembali ke beranda">
            <Logo size={44} />
          </Link>
          <Outlet />
        </div>
      </main>

      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-center lg:p-12">
        <IslamicPattern className="text-primary-foreground" intensity={0.14} />
        <div className="relative space-y-4">
          <p className="arabic text-2xl" dir="rtl" lang="ar">
            {SITE.bismillah}
          </p>
          <p className="text-lg font-semibold">{SITE.name}</p>
          <p className="max-w-sm text-sm leading-relaxed opacity-90">{SITE.tagline}</p>
        </div>
      </aside>
    </div>
  );
}
