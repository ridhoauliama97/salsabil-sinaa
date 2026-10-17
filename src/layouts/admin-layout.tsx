import { useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, PanelLeftClose, PanelLeftOpen, User } from "lucide-react";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { SearchInput } from "@/components/shared/search-input";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ADMIN_NAV, getAdminBreadcrumbs } from "@/lib/nav";
import { useAuth } from "@/hooks/use-auth";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

interface AdminLayoutProps {
  /** Reserved for overrides; the name comes from the signed-in user. */
  onGlobalSearch?: (query: string) => void;
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {ADMIN_NAV.map((group) => (
        <div key={group.title}>
          <h2 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {group.title}
          </h2>
          <ul className="space-y-1">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/admin"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      "hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive &&
                        "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                    )
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Admin shell (SPEC §5): collapsible grouped sidebar, top bar with global
 * search / notifications / theme toggle / user menu, and breadcrumbs.
 *
 * On mobile the sidebar becomes a Sheet drawer; on desktop it can collapse to
 * icons only. Collapsed state is remembered for the session.
 */
export function AdminLayout({ onGlobalSearch }: AdminLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerButtonRef = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  // Behind RoleGuard, so a session and roles are always present here.
  const { user, roles, signOut } = useAuth();
  const crumbs = getAdminBreadcrumbs(location.pathname);

  const userName =
    user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? roles[0] ?? "Pengguna";

  return (
    <div
      className={cn(
        "min-h-screen",
        collapsed ? "lg:grid lg:grid-cols-[4.5rem_1fr]" : "lg:grid lg:grid-cols-[17rem_1fr]",
      )}
    >
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen flex-col border-r bg-card lg:flex",
          collapsed && "items-center",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b px-4",
            collapsed ? "justify-center px-2" : "justify-between",
          )}
        >
          {collapsed ? (
            <Link
              to="/admin"
              aria-label={`${SITE.name} — Dashboard`}
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="text-lg font-extrabold text-primary">SS</span>
            </Link>
          ) : (
            <>
              <Link
                to="/admin"
                className="flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`${SITE.name} — Dashboard`}
              >
                <span className="text-lg font-extrabold tracking-tight text-primary">
                  Salsabil Sinaa
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCollapsed(true)}
                aria-label="Ciutkan menu"
              >
                <PanelLeftClose className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        {collapsed ? (
          <nav aria-label="Menu admin (terciut)" className="flex-1 space-y-4 overflow-y-auto py-4">
            {ADMIN_NAV.flatMap((group) => group.items).map((item) => (
              <div key={item.to} className="flex justify-center">
                <NavLink
                  to={item.to}
                  end={item.to === "/admin"}
                  title={item.label}
                  className={({ isActive }) =>
                    cn(
                      "flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive &&
                        "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                    )
                  }
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">{item.label}</span>
                </NavLink>
              </div>
            ))}
          </nav>
        ) : (
          <SidebarNav />
        )}

        {collapsed ? (
          <div className="flex justify-center border-t py-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              aria-label="Perluas menu"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetContent
              side="left"
              className="flex w-72 flex-col p-0 lg:hidden"
              // Keyboard users must land back on the button they opened the
              // drawer with — there is no Radix trigger to restore focus to.
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                drawerButtonRef.current?.focus();
              }}
            >
              <SheetHeader className="border-b px-4 py-4 text-left">
                <SheetTitle className="text-base font-extrabold text-primary">
                  Salsabil Sinaa
                </SheetTitle>
              </SheetHeader>
              <SidebarNav onNavigate={() => setDrawerOpen(false)} />
            </SheetContent>
          </Sheet>

          <Button
            ref={drawerButtonRef}
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu admin"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="hidden min-w-0 flex-1 sm:block">
            <SearchInput
              value={search}
              onValueChange={(next) => {
                setSearch(next);
                onGlobalSearch?.(next);
              }}
              placeholder="Cari data…"
              label="Pencarian global"
              className="max-w-sm"
            />
          </div>

          <div className="ml-auto flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifikasi" className="relative">
                  <Bell className="h-4 w-4" />
                  <span
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  <span className="sr-only">Notifikasi (3 belum dibaca)</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Notifikasi</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="p-2 text-sm text-muted-foreground">Tidak ada notifikasi baru.</div>
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
                    aria-hidden="true"
                  >
                    {userName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm md:inline">{userName}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{SITE.shortName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled>
                  <User className="h-4 w-4" />
                  Profil saya
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate("/admin/pengaturan")}>
                  Pengaturan
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    void signOut().then(() => navigate("/login", { replace: true }));
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="border-b bg-card/40 px-4 py-2 lg:px-6">
          <Breadcrumbs items={crumbs} />
        </div>

        <main id="konten-utama" className="flex-1 p-4 lg:p-6" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
