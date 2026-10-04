import { Link, Outlet } from "react-router-dom";

import { IslamicPattern } from "@/components/shared/islamic-pattern";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SITE } from "@/lib/site";

/**
 * Centred, split-screen shell for login / forgot / reset password (SPEC §3).
 * The brand panel is hidden on small screens so the form owns the viewport.
 */
export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col lg:grid lg:grid-cols-2">
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <main className="flex items-center justify-center px-4 py-16">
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
