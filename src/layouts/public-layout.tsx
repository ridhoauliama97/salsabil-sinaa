import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu } from "lucide-react";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { PUBLIC_NAV_LINKS, SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Public site chrome: sticky navbar that collapses into a Sheet on mobile, plus
 * the site footer (SPEC §3).
 */
export function PublicLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="container flex h-16 items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center rounded-md"
            aria-label={`${SITE.name} — Beranda`}
          >
            <Logo size={36} />
          </Link>

          <nav aria-label="Menu utama" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {PUBLIC_NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === "/"}
                    className={({ isActive }) =>
                      cn(
                        "block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary hover:text-primary",
                        isActive && "bg-secondary text-primary",
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/login">Login</Link>
            </Button>

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader>
                  <SheetTitle className="text-left">Menu</SheetTitle>
                </SheetHeader>
                <nav aria-label="Menu seluler" className="mt-6 overflow-y-auto">
                  <ul className="flex flex-col gap-1">
                    {PUBLIC_NAV_LINKS.map((link) => (
                      <li key={link.to}>
                        <NavLink
                          to={link.to}
                          end={link.to === "/"}
                          onClick={() => setOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary",
                              isActive && "bg-secondary text-primary",
                            )
                          }
                        >
                          {link.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="mt-4 w-full">
                    <Link to="/login" onClick={() => setOpen(false)}>
                      Login
                    </Link>
                  </Button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="konten-utama" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 bg-primary text-primary-foreground">
        <div className="container grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo size={40} className="[&_span]:text-primary-foreground" />
            <p className="mt-3 text-sm leading-relaxed opacity-90">{SITE.tagline}</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide opacity-80">Tautan</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {PUBLIC_NAV_LINKS.slice(0, 5).map((link) => (
                <li key={link.to}>
                  <Link className="opacity-90 transition-opacity hover:opacity-100" to={link.to}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide opacity-80">Kontak</h2>
            <address className="mt-3 space-y-1 text-sm not-italic opacity-90">
              <p>{SITE.address}</p>
              <p>
                <a className="hover:underline" href={`tel:${SITE.phone.replace(/\s/g, "")}`}>
                  {SITE.phone}
                </a>
              </p>
              <p>
                <a className="hover:underline" href={`mailto:${SITE.email}`}>
                  {SITE.email}
                </a>
              </p>
            </address>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide opacity-80">Program</h2>
            <ul className="mt-3 space-y-2 text-sm opacity-90">
              <li>RA — Raudhatul Athfal</li>
              <li>TPA — Taman Pendidikan Al-Qur&apos;an</li>
              <li>MDA — Madrasah Diniyah Awaliyah</li>
              <li>Program Tahfiz</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-primary-foreground/20">
          <p className="container py-5 text-center text-xs opacity-80">
            &copy; {new Date().getFullYear()} {SITE.name}. Hak cipta dilindungi.
          </p>
        </div>
      </footer>
    </div>
  );
}
